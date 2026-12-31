/**
 * The orgops judge in tests, over a local chat completions endpoint.
 * `fakeJudge` passes every criterion, for checks that do not read text.
 * `recordedJudge` answers from a committed tape of the real judge's
 * replies; a request the tape lacks goes to the real judge when
 * OPENAI_API_KEY is set (and is added to the tape), and fails otherwise.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

type Reply = { status: number; body: string }
export type Env = Record<string, string>

async function serve(answer: (request: any, raw: string) => Promise<Reply>) {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const reply = await answer(JSON.parse(raw), raw).catch((error) => ({ status: 500, body: String(error) }))
    res.writeHead(reply.status, { 'content-type': 'application/json' }).end(reply.body)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  const env: Env = { OPENAI_API_KEY: 'test-only', OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1` }
  return { env, close: () => new Promise<void>((resolve) => server.close(() => resolve())) }
}

function completion(content: unknown): Reply {
  return { status: 200, body: JSON.stringify({ choices: [{ message: { role: 'assistant', content: JSON.stringify(content) } }] }) }
}

/** A judge that passes every criterion it is asked and reads each text
 * as `extraction` returns for its instructions (when given). */
export function fakeJudge(extraction?: (instructions: string) => unknown) {
  return serve(async (request) => {
    if (request.response_format.json_schema.name === 'extraction') {
      if (extraction === undefined) throw new Error('fake judge has no extraction')
      return completion(extraction(String(request.messages.at(-1).content)))
    }
    const ids: string[] = request.response_format.json_schema.schema.required
    return completion(Object.fromEntries(ids.map((id) => [id, { reason: 'fake judge', pass: true }])))
  })
}

/** The real judge's replies, from `tape` (JSON), recording any it lacks
 * when OPENAI_API_KEY is set. */
export async function recordedJudge(tape: URL) {
  const recorded: Record<string, string> = existsSync(tape) ? JSON.parse(readFileSync(tape, 'utf8')) : {}
  const used: Record<string, string> = {}
  const live = process.env.OPENAI_API_KEY
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')
  const server = await serve(async (request, raw) => {
    const key = createHash('sha256').update(raw).digest('hex')
    if (!(key in recorded)) {
      if (!live) throw new Error('Unrecorded judge request; set OPENAI_API_KEY to record it')
      const response = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${live}` },
        body: JSON.stringify(request),
      })
      if (!response.ok) return { status: response.status, body: await response.text() }
      const content = (await response.json()).choices?.[0]?.message?.content
      if (typeof content !== 'string') return { status: 502, body: 'no judge content' }
      recorded[key] = content
    }
    used[key] = recorded[key]!
    return { status: 200, body: JSON.stringify({ choices: [{ message: { role: 'assistant', content: used[key] } }] }) }
  })
  return {
    env: server.env,
    close: async () => {
      await server.close()
      // A recording run keeps exactly the replies this run used.
      if (live) writeFileSync(tape, JSON.stringify(Object.fromEntries(Object.entries(used).sort()), null, 1) + '\n')
    },
  }
}
