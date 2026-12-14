import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { Socket } from 'node:net'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

export const tools = ['api_search', 'api_fetch', 'base64_encode', 'get_current_time'] as const
export type Tool = (typeof tools)[number]
export type Snapshot = { doc: { name: string; doc: string }[] }
type Call = { op: 'call'; snapshot: Snapshot; tool: Tool; args: Record<string, unknown> }
type Grade = { op: 'grade'; snapshot: Snapshot; task: string; source: string }
type CallResult = { text: string; snapshot: Snapshot | null }
type GradeResult = { partial_credit: number; task_completed_correctly: number; assertions: unknown[] }

const engine = fileURLToPath(new URL('./engine.py', import.meta.url))
const python = ['../', '../../../../']
  .map((base) => fileURLToPath(new URL(base + '.venv/bin/python3', import.meta.url)))
  .find(existsSync) ?? 'python3'

// Each fake server and grading daemon shares one interpreter across its runs.
// Only one line is in flight. A reply always belongs to the current request.
function start() {
  const child = spawn(python, ['-I', '-B', engine], {
    env: { PATH: process.env.PATH, TZ: 'UTC' },
  })
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })
  const stopped = new AbortController()
  const stop = (reason: Error) => {
    stopped.abort(reason)
    child.kill('SIGKILL')
  }
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', (data) => {
    stderr = (stderr + data).slice(-2000)
  })
  child.on('error', stop)
  child.stdin.on('error', stop)
  child.on('close', (code) => stopped.abort(new Error(`AutomationBench worker exited (${code}): ${stderr}`)))

  // An idle worker must not keep a one-shot verifier or test process alive.
  function keepAlive(active: boolean) {
    const method = active ? 'ref' : 'unref'
    child[method]()
    for (const stream of [child.stdin, child.stdout, child.stderr]) {
      if (stream instanceof Socket) stream[method]()
    }
  }

  async function send(request: Call | Grade, deadline: AbortSignal) {
    const signal = AbortSignal.any([deadline, stopped.signal])
    keepAlive(true)
    try {
      const data = JSON.stringify(request) + '\n'
      const reply = once(lines, 'line', { signal })
      child.stdin.write(data)
      const [line] = await reply
      return JSON.parse(line)
    } catch (error) {
      // A cancelled reply cannot be allowed to reach the next trial.
      const reason = signal.reason ?? error
      stop(reason)
      throw reason
    } finally {
      keepAlive(false)
    }
  }
  return { send, stopped: stopped.signal }
}

let worker: ReturnType<typeof start> | undefined
let ready = Promise.resolve()

export function run(request: Call, deadline: AbortSignal): Promise<CallResult>
export function run(request: Grade, deadline: AbortSignal): Promise<GradeResult>
export function run(request: Call | Grade, deadline: AbortSignal) {
  const result = ready.then(async () => {
    deadline.throwIfAborted()
    if (!worker || worker.stopped.aborted) worker = start()
    const reply = await worker.send(request, deadline)
    if (reply.error !== undefined) throw new Error(`AutomationBench: ${reply.error}`)
    if (request.op === 'call' && (typeof reply.result?.text !== 'string' ||
        (reply.result.snapshot !== null && !Array.isArray(reply.result.snapshot?.doc))))
      throw new Error('Invalid AutomationBench tool response')
    return reply.result
  })
  ready = result.then(() => {}, () => {})
  return result
}
