import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'
import { Router } from '../../../vfs-bench-2/submodule/mirage/integ/server/kit/typescript/route.ts'
import { call, verifierQuery } from '../../../vfs-bench-2/datasets/erpbench/mocks/erpbench/handlers.ts'
import { restRoutes } from '../../../vfs-bench-2/datasets/erpbench/mocks/erpbench/routes.ts'
import { AS_OF } from '../../../vfs-bench-2/datasets/erpbench/mocks/erpbench/world.ts'
import { pyLoads } from '../../../vfs-bench-2/datasets/erpbench/mocks/erpbench/py.ts'
import { scoreEpisode } from '../../../vfs-bench-2/datasets/erpbench/graders/index.ts'
import seeds from './seed-hashes.json' with { type: 'json' }

const db = { file: 'world.sqlite' }
const routes = new Router(restRoutes())
const clock = { nowMs: () => Date.parse(AS_OF) }
let fixture

function init(text) {
  const seed = JSON.parse(text)
  const task = seed.task.task_id
  if (!Object.hasOwn(seeds, task) || createHash('sha256').update(seed.sql).digest('hex') !== seeds[task]) {
    throw new Error('Unrecognized ERPBench seed')
  }
  fixture = text
  mkdirSync('kit', { recursive: true })
  writeFileSync(`kit/${task}.json`, text)
  const conn = new DatabaseSync(db.file)
  try {
    conn.exec(seed.sql)
    conn.exec('CREATE TABLE _seed(task TEXT); CREATE TABLE _trace(idx INTEGER PRIMARY KEY, entry TEXT NOT NULL); CREATE TABLE _seen(idx INTEGER PRIMARY KEY, at_ms INTEGER NOT NULL, witness TEXT NOT NULL)')
    conn.prepare('INSERT INTO _seed VALUES (?)').run(task)
  } finally {
    conn.close()
  }
}

async function request(msg) {
  switch (msg.op) {
    case 'init': init(msg.fixture); return true
    case 'snapshot': return { fixture, database: readFileSync(db.file).toString('base64') }
    case 'load':
      init(msg.snapshot.fixture)
      writeFileSync(db.file, Buffer.from(msg.snapshot.database, 'base64'))
      return true
    case 'call': {
      if (msg.service === 'mount') {
        const { method, path, headers, observedAt } = msg.args
        const url = new URL(path, 'http://erpbench')
        const hit = routes.match(method, url.pathname)
        if (!hit) return { status: 404, body: '', headers: {} }
        const reads = []
        const onRead = (index, witness) => reads.push([index, witness])
        const reply = await hit.spec.handler({ db, clock, params: hit.params, query: url.searchParams, headers, url, observedAt, onRead })
        return { ...reply, reads, body: Buffer.from(reply.body ?? '').toString('base64') }
      }
      const reply = call({ db, clock, params: { tool: msg.tool }, body: Buffer.from(JSON.stringify(msg.args)) })
      return reply.body.toString()
    }
    case 'state':
      return Object.fromEntries(['baseline', 'snapshot', 'trace', 'model', 'seen'].map(key =>
        [key, verifierQuery(db, key, clock.nowMs()).rows[0].json]))
    case 'grade': {
      const s = msg.state
      const hidden = new Set(JSON.parse(s.seen).map(read => read.idx))
      for (const index of msg.visibleReads) hidden.delete(index)
      const trace = pyLoads(s.trace).filter(entry => !hidden.has(Number(entry.index)))
      return scoreEpisode(pyLoads(msg.task), pyLoads(s.model), pyLoads(s.baseline), pyLoads(s.snapshot), trace)
    }
    default: throw new Error('Unknown ERPBench operation')
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  try { console.log(JSON.stringify({ result: await request(JSON.parse(line)) })) }
  catch (err) { console.log(JSON.stringify({ error: err.message })) }
}
