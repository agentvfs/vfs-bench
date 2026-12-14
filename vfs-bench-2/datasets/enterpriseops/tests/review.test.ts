import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { Clock, type Ctx } from '#mock-kit'
import { verify } from '../../../workspace/verify.ts'
import corrections from '../graders/corrections.json' with { type: 'json' }
import { outcomesFor } from '../graders/review.ts'
import { callTool, verifierRows, type RunClient } from '../mocks/enterpriseops/fake.ts'
import { Conn } from '../mocks/enterpriseops/sqlite.ts'
import { csm } from '../mocks/enterpriseops_csm/spec.ts'

const suite = new URL('../', import.meta.url)
const release = new URL('../../../../datasets/enterpriseops/', import.meta.url)
const schema = readFileSync(new URL('mocks/enterpriseops_csm/schema.sql', suite), 'utf8')
const server = 'sn-csm-server'

// Use Harbor's actual query order, including the original and added checks.
const definitions = JSON.parse(execFileSync(process.env.VFSBENCH_TEST_PYTHON ?? 'python3', [
  '-I', '-B', '-c',
  'import json,runpy,sys; print(json.dumps(runpy.run_path(sys.argv[1])["definitions"]()))',
  fileURLToPath(new URL('graders/verifier.py', suite)),
], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }))

test('standalone corrections match the nine shared CSM rules and pinned verifier files', () => {
  assert.equal(Object.keys(definitions).length, 103)
  assert.equal(Object.keys(corrections).length, 9)
  execFileSync(process.env.VFSBENCH_TEST_PYTHON ?? 'python3', [
    '-I', '-B', fileURLToPath(new URL('graders/build_corrections.py', suite)), '--check',
  ])
})

for (const task of Object.keys(definitions)) {
  test(`CSM seed fails and solution passes: ${task}`, async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'enterpriseops-review-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const file = join(dir, 'run.sqlite')
    const manifest = JSON.parse(readFileSync(new URL(`tasks/${task}/manifest.json`, release), 'utf8'))
    const seed = manifest.assets.find((a: { target: string }) => a.target === 'mock/seed.sql')
    const clock = new Clock()
    clock.setEpoch(manifest.epoch)
    const db = new Conn(file, () => Date.parse(manifest.epoch))
    try {
      csm.seed(db, schema, readFileSync(new URL(seed.path, release), 'utf8'))
      db.execute('CREATE TABLE _seed (db TEXT)')
      db.execute('INSERT INTO _seed VALUES (?)', [manifest.seed_id])
      db.commit()
    } finally {
      db.close()
    }

    const queries: string[] = definitions[task].native_state[server].queries
    const verifiers = readFileSync(new URL(`${task}/workspace/verifier/verifiers.json`, suite))
    const grade = () => {
      const rows = queries.map((query, i) => {
        const result = verifierRows(file, query, Date.parse(clock.lastIso()))
        assert.ok(result.rows, result.error)
        return [`query-${i}`, result.rows]
      })
      return verify({
        dataset: 'enterpriseops', task, states: { [server]: Object.fromEntries(rows) },
        files: { '/tests/verifiers.json': verifiers.toString('base64') }, timeoutSeconds: 20,
      })
    }
    assert.equal((await grade()).score, 0)
    const calls = JSON.parse(readFileSync(new URL(`solutions/${task}.json`, suite), 'utf8'))
    async function run(tool: string, args: object) {
      const context = {
        db: { file }, headers: manifest.headers, clock, body: Buffer.from(JSON.stringify(args ?? {})),
      } as Ctx<RunClient>
      const reply = await callTool(csm, tool, context)
      assert.ok(reply.status < 400, `${tool}: ${reply.body}`)
    }
    for (const { tool, args } of calls) await run(tool, args)
    const final = await grade()
    assert.equal(final.score, 1, JSON.stringify(final.checks))
    const upstream = final.rewards?.upstream_score ?? final.score
    assert.equal(upstream, Object.hasOwn(corrections, task) ? 0 : 1)
    const base = corrections[task as keyof typeof corrections]?.checks.length ?? JSON.parse(verifiers.toString()).length
    assert.equal(final.rewards?.verifiers, base + outcomesFor(task).length)
    if (task.endsWith('f075229a')) {
      await run('update_case', { case_id: 1233, state: 'in_progress' })
      assert.equal((await grade()).score, 0, 'starting the timer must not change case state')
    }
  })
}
