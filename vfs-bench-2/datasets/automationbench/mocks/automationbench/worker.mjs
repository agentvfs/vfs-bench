import { createInterface } from 'node:readline'
import { callTool, TOOLS } from './call.ts'

// The controller owns each run's two serialized documents. Nothing in
// this worker survives a call except the imported handlers and API index.
async function call({ op, snapshot, tool, args }) {
  if (op !== 'call' || !Object.hasOwn(TOOLS, tool)) throw new Error('Unknown tool')
  const rows = new Map(snapshot?.doc.map(({ name, doc }) => [name, doc]))
  const text = await callTool({
    read: async (name) => rows.get(name) ?? null,
    write: async (name, doc) => rows.set(name, doc),
  }, tool, args)
  return {
    text,
    snapshot: snapshot && { doc: Array.from(rows, ([name, doc]) => ({ name, doc })) },
  }
}

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  try {
    const result = await call(JSON.parse(line))
    process.stdout.write(JSON.stringify({ result }) + '\n')
  } catch (error) {
    process.stdout.write(JSON.stringify({ error: String(error) }) + '\n')
  }
}
