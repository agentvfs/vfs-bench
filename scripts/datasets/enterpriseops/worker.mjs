import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Clock } from '../../../vfs-bench-2/state/mock-kit/integ/server/kit/typescript/clock.ts'
import { callTool, verifierRows } from '../../../vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/fake.ts'
import { Conn } from '../../../vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/sqlite.ts'
import { csm } from '../../../vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/spec.ts'
import { outcomesFor, review } from '../../../vfs-bench-2/datasets/enterpriseops/graders/review.ts'
import { scoreState } from '../../../vfs-bench-2/datasets/enterpriseops/graders/index.ts'
import definitions from '../../../vfs-bench-2/datasets/enterpriseops/graders/manifest.json' with { type: 'json' }
import schema from '../../../vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/schema.sql'
import seeds from './seed-hashes.json' with { type: 'json' }
import corrections from './corrected-verifiers.json' with { type: 'json' }

const server = 'sn-csm-server'
const db = { file: 'csm.sqlite' }
const clock = new Clock()
let fixture
const sha256 = (text) => createHash('sha256').update(text).digest('hex')

function init({ task, seed, sql, epoch, headers }) {
  if (!Object.hasOwn(definitions.tasks, task) || !Object.hasOwn(seeds, seed) || sha256(sql) !== seeds[seed]) {
    throw new Error('Unrecognized EnterpriseOps task or seed')
  }
  const conn = new Conn(db.file, () => Date.parse(epoch))
  try {
    csm.seed(conn, schema, sql)
    conn.execute('CREATE TABLE _seed (db TEXT)')
    conn.execute('INSERT INTO _seed VALUES (?)', [seed])
    conn.commit()
  } finally {
    conn.close()
  }
  fixture = { task, headers }
  clock.setEpoch(epoch)
}

function grade(verifiers, digest, state, prefix = '') {
  if (sha256(verifiers) !== digest) throw new Error('Unrecognized CSM verifiers')
  const result = scoreState(JSON.parse(verifiers), (name, table) => {
    if (name !== server || !Object.hasOwn(state, prefix + table)) throw new Error('Missing CSM verifier state')
    return state[prefix + table]
  })
  return result
}

async function request(m) {
  switch (m.op) {
    case 'init':
      init(m.fixture)
      return true
    case 'snapshot':
      return { fixture, clock: clock.snapshot(), database: readFileSync(db.file).toString('base64') }
    case 'load':
      fixture = m.snapshot.fixture
      clock.load(m.snapshot.clock)
      writeFileSync(db.file, Buffer.from(m.snapshot.database, 'base64'))
      return true
    case 'call': {
      if (m.service !== server || !Object.hasOwn(csm.tools, m.tool)) throw new Error('Unknown CSM tool')
      const reply = await callTool(csm, m.tool, { db, clock, headers: fixture.headers, body: Buffer.from(JSON.stringify(m.args)) })
      return { text: reply.body.toString(), isError: reply.status >= 400 }
    }
    case 'state': {
      const { queries } = definitions.tasks[fixture.task].native_state[server]
      const now = Date.parse(clock.lastIso())
      const read = (queries, prefix) => queries.map((query, index) => {
        const answer = verifierRows(db.file, query, now)
        return [`${prefix}query-${index}`, answer.rows ?? [{ __error__: answer.error }]]
      })
      return Object.fromEntries([
        ...read(queries, ''),
        ...read(outcomesFor(fixture.task).map((c) => c.query), 'outcome-'),
        ...read(corrections[fixture.task]?.queries ?? [], 'corrected-'),
      ])
    }
    case 'grade': {
      const original = definitions.tasks[m.task]?.files['verifiers.json']
      const correction = corrections[m.task]
      const upstream = grade(m.upstream_verifiers ?? m.verifiers, original, m.state)
      const base = correction
        ? grade(m.verifiers, correction.sha256, m.state, correction.queries ? 'corrected-' : '')
        : upstream
      const result = review(m.task, base, (i) => m.state[`outcome-query-${i}`])
      const details = { ...result.rewards, checks: result.checks }
      if (result !== upstream) {
        details.upstream_score = upstream.score
        details.upstream = { ...upstream.rewards, checks: upstream.checks }
      }
      return details
    }
    default: throw new Error('Unknown EnterpriseOps operation')
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  try { console.log(JSON.stringify({ result: await request(JSON.parse(line)) })) }
  catch (err) { console.log(JSON.stringify({ error: err.message })) }
}
