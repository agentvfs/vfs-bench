// Older cached runtimes provide the upstream verifier and its snapshot
// readers. Apply the packaged rules to the same frozen bytes without
// modifying an existing installation or running a second verifier.
import { pathToFileURL } from 'node:url'

const runtime = (path) => import(pathToFileURL(path).href)
const { verify } = await runtime('workspace/verify.ts')
const { review } = await runtime(process.argv[2])
let data = ''
process.stdin.setEncoding('utf8')
for await (const chunk of process.stdin) data += chunk
const input = JSON.parse(data)
const upstream = await verify(input)
const context = {
  input,
  rows: (source, table) => [...input.states[source][table]],
  json(path, fallback) {
    const bytes = input.files[path]
    return bytes === undefined ? fallback : JSON.parse(Buffer.from(bytes, 'base64').toString('utf8'))
  },
}
let helpers
if (input.dataset === 'liveclawbench') {
  const { GWS, mails } = await runtime('workspace/grader.ts')
  const { events } = await runtime('datasets/liveclawbench/graders/calendar.ts')
  helpers = { GWS, mails, events }
}
const grade = review(context, upstream, helpers)
process.stdout.write(JSON.stringify(grade) + '\n')
