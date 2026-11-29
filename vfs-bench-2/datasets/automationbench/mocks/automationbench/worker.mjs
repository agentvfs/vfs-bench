import { createInterface } from 'node:readline'
import { callTool, TOOLS } from './call.ts'

const rows = new Map()
const docs = {
  read: async (name) => rows.get(name) ?? null,
  write: async (name, doc) => rows.set(name, doc),
}

function restore(snapshot) {
  for (const name of ['meta', 'world']) {
    const row = snapshot.doc.find((row) => row.name === name)
    if (typeof row?.doc !== 'string') throw new Error(`Missing ${name} document`)
    rows.set(name, row.doc)
  }
}

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  try {
    const msg = JSON.parse(line)
    let result = null
    switch (msg.op) {
      case 'init': restore(msg.fixture); break
      case 'load': restore(msg.snapshot); break
      case 'snapshot':
      case 'state':
        result = { doc: Array.from(rows, ([name, doc]) => ({ name, doc })) }
        break
      case 'call':
        if (!Object.hasOwn(TOOLS, msg.tool)) throw new Error('Unknown tool')
        result = await callTool(docs, msg.tool, msg.args)
        break
      default: throw new Error('Unknown operation')
    }
    process.stdout.write(JSON.stringify({ result }) + '\n')
  } catch (error) {
    process.stdout.write(JSON.stringify({ error: String(error) }) + '\n')
  }
}
