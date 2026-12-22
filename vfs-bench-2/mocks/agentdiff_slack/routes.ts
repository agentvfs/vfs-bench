/**
 * Upstream's Slack routes (api/methods.py's `routes` and `slack_endpoint`):
 * `/<method>` and `/api/<method>`, GET or POST, served at the run as
 * upstream serves them at `/api/env/<env>/services/slack/...`.
 *
 * Each request is one unit of work (`../agentdiff/store.ts`). A method's
 * parameters are `_get_params_async`'s: a GET's query, a POST's JSON body,
 * or, failing that, its form. `slack_endpoint` answers a SlackAPIError with
 * `{"ok": false, "error": ...}` at its status, and anything else the
 * handler raises with a 500 `internal_error`; either way the middleware
 * then commits what the session holds. A database error leaves the session
 * failed, so its commit fails and the middleware rolls back, as does a
 * write the commit's flush refuses (a deleted message a reply still
 * names); both answer the middleware's 500.
 */
import { route } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { Ctx, KitRoute, Reply } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { jsonLoads } from '../automationbench/pyjson.ts'
import { JSON_TYPE, Unit, jsonBody } from '../agentdiff/store.ts'
import type { SlackClient } from './config.ts'
import { SCHEMA } from './config.ts'
import { HANDLERS } from './methods.ts'
import { DbError, type Req, SlackAPIError } from './ops.ts'

type C = SlackClient

/** Starlette's `request.query_params.get(k)` per key: the last value. */
function queryParams(ctx: Ctx<C>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of ctx.query) out[k] = v
  return out
}

/** A form body's fields, as `dict(await request.form())` gives them. */
function formParams(ctx: Ctx<C>): Record<string, unknown> {
  const type = String(ctx.headers['content-type'] ?? '')
  const out: Record<string, unknown> = {}
  if (/^\s*application\/x-www-form-urlencoded/i.test(type)) {
    for (const [k, v] of new URLSearchParams(ctx.body.toString('latin1'))) out[k] = Buffer.from(v, 'latin1').toString('utf8')
    return out
  }
  const mt = /^\s*multipart\/form-data\s*;.*boundary="?([^";]+)"?/is.exec(type)
  if (mt === null) return out
  const boundary = `--${mt[1]!}`
  for (const part of ctx.body.toString('latin1').split(boundary).slice(1)) {
    if (part.startsWith('--')) break
    const at = part.indexOf('\r\n\r\n')
    if (at === -1) continue
    const head = part.slice(0, at)
    const name = /\bname="([^"]*)"/i.exec(head)?.[1]
    if (name === undefined) continue
    const value = part.slice(at + 4).replace(/\r\n$/, '')
    out[name] = Buffer.from(value, 'latin1').toString('utf8')
  }
  return out
}

/** `_get_params_async(request)`. */
function params(ctx: Ctx<C>, method: string): unknown {
  if (method === 'GET' || method === 'HEAD') return queryParams(ctx)
  try {
    return jsonLoads(new TextDecoder('utf-8', { fatal: true }).decode(ctx.body))
  } catch {
    // Not JSON: the form, if it is one.
  }
  try {
    return formParams(ctx)
  } catch {
    return {}
  }
}

const out = (status: number, body: unknown): Reply => ({ status, body: jsonBody(body), headers: { 'Content-Type': JSON_TYPE } })
const INTERNAL = { ok: false, error: 'internal_error' }

function endpoint(method: string): (ctx: Ctx<C>) => Reply {
  return (ctx) => {
    const handler = HANDLERS[ctx.params.endpoint!]
    if (handler === undefined) return out(404, { ok: false, error: 'unsupported_endpoint' })
    const unit = new Unit(ctx.db.file, SCHEMA, ctx.clock, {}, ctx.run)
    const req: Req = { u: unit, commitFails: false }
    let reply: Reply
    try {
      unit.begin()
      try {
        reply = out(200, handler(req, params(ctx, method) as Record<string, unknown>))
      } catch (e) {
        if (e instanceof SlackAPIError) reply = out(e.status, { ok: false, error: e.detail, ...e.extra })
        else {
          if (e instanceof DbError) req.aborted = true
          process.stderr.write(`agentdiff_slack: ${ctx.url.pathname}: ${(e as Error).stack ?? String(e)}\n`)
          reply = out(500, INTERNAL)
        }
      }
      if (req.commitFails) throw new DbError('the commit violates a foreign key')
      // An aborted transaction's COMMIT is Postgres' ROLLBACK.
      if (req.aborted) unit.rollback()
      else unit.commit()
    } catch (e) {
      unit.rollback()
      if (!(e instanceof DbError)) process.stderr.write(`agentdiff_slack: ${ctx.url.pathname}: ${(e as Error).stack ?? String(e)}\n`)
      reply = out(500, INTERNAL)
    } finally {
      unit.close()
    }
    return reply
  }
}

/** Starlette's plain-text 404 and 405. */
const text = (status: number, body: string, headers: Record<string, string> = {}): Reply => ({
  status,
  body: Buffer.from(body),
  headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers },
})

export function slackRoutes(): KitRoute<C>[] {
  const routes: KitRoute<C>[] = []
  for (const path of ['/api/:endpoint', '/:endpoint']) {
    for (const method of ['GET', 'POST']) routes.push(route<C>(method, path, endpoint(method), { write: true }))
    for (const method of ['PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      routes.push(route<C>(method, path, () => text(405, 'Method Not Allowed', { allow: 'GET, HEAD, POST' })))
    }
  }
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) routes.push(route<C>(method, '/*rest', () => text(404, 'Not Found')))
  return routes
}
