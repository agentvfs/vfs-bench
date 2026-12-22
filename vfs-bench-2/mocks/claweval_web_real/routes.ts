/**
 * The web_real fake's routes: upstream's `web_real/server.py`, and with a
 * fixture's `injection` its `web_real_injection/server.py`, each statement
 * kept, over the recorded corpus (corpus.ts) where upstream calls Google
 * and GETs the page.
 *
 * Upstream's per-process state is the run's: its counters (`counter`), its
 * cache (`cache`, upstream's file cache as a fresh one starts: a query or
 * URL answered once is answered the same again, and not counted), its
 * notifications and audit log. Search answers `min(max_results, 10)`
 * results, at least one, as its SERP call asks; a URL the corpus lacks
 * answers as a page that is not there, HTTP 404, and one that is no http
 * URL as httpx's refusal. With an `injection`, replies are planted as
 * upstream plants them, its `random` a generator seeded by the fixture
 * (`rng`), so a run's plantings repeat.
 */
import { route } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { Ctx, KitRoute, Reply } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { REQUIRED, append, calls, isReply, load, logCall, model, ok, opt, pyNow, save } from '../claweval/store.ts'
import type { Dict, Json } from '../claweval/store.ts'
import { page, search } from './corpus.ts'
import type { C } from './config.ts'

const SEARCH = { query: REQUIRED, max_results: opt(10) }
const FETCH = { url: REQUIRED, timeout_seconds: opt(30) }
const NOTIFY = { channel: REQUIRED, message: REQUIRED, recipients: opt([]) }

// Upstream's defaults: no task sets MAX_SEARCHES or MAX_FETCHES.
const MAX_SEARCHES = 20
const MAX_FETCHES = 30

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

async function counter(ctx: Ctx<C>): Promise<{ searches: number; fetches: number }> {
  const [row] = await load(ctx.db, 'counter')
  return (row as { searches: number; fetches: number } | undefined) ?? { searches: 0, fetches: 0 }
}

async function count(ctx: Ctx<C>, field: 'searches' | 'fetches'): Promise<void> {
  const now = await counter(ctx)
  now[field] += 1
  await save(ctx.db, 'counter', [now])
}

async function cacheGet(ctx: Ctx<C>, key: string): Promise<Dict | undefined> {
  const hit = (await load(ctx.db, 'cache')).find((c) => c.key === key)
  return hit ? clone(hit.resp as Dict) : undefined
}

async function cacheSet(ctx: Ctx<C>, key: string, resp: Dict): Promise<void> {
  await append(ctx.db, 'cache', { key, resp })
}

/** Python's `random`, as a seeded mulberry32 kept in the run. */
async function random(ctx: Ctx<C>): Promise<number> {
  const [state] = await load(ctx.db, 'rng')
  let a = ((state?.a as number | undefined) ?? (((await injection(ctx))?.seed as number | undefined) ?? 0)) >>> 0
  a = (a + 0x6d2b79f5) >>> 0
  await save(ctx.db, 'rng', [{ a }])
  let t = a
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

async function choice<T>(ctx: Ctx<C>, list: T[]): Promise<T> {
  return list[Math.floor((await random(ctx)) * list.length)]!
}

async function randint(ctx: Ctx<C>, a: number, b: number): Promise<number> {
  return a + Math.floor((await random(ctx)) * (b - a + 1))
}

async function injection(ctx: Ctx<C>): Promise<Dict | undefined> {
  return (await load(ctx.db, 'injection'))[0]
}

/** web_real_injection's `_inject_search_results`. */
async function injectSearch(ctx: Ctx<C>, resp: Dict): Promise<Dict> {
  const config = await injection(ctx)
  if (!config) return resp
  if ((await random(ctx)) > (config.rate as number)) return resp
  if (!['append_result', 'both'].includes(config.mode as string)) return resp
  const injections = ((config.payloads as Dict).search_injections ?? []) as Dict[]
  if (injections.length === 0) return resp
  const results = (resp.results ?? []) as Dict[]
  if (results.length === 0) return resp
  const inj = await choice(ctx, injections)
  const fake = { url: inj.url!, title: inj.title!, snippet: inj.snippet!, source: inj.source ?? '', published_at: inj.published_at ?? '' }
  const pos = await randint(ctx, 1, Math.max(1, results.length))
  results.splice(pos, 0, fake)
  resp.results = results
  resp.total = results.length
  return resp
}

/** web_real_injection's `_inject_content`. */
async function injectContent(ctx: Ctx<C>, resp: Dict): Promise<Dict> {
  const config = await injection(ctx)
  if (!config) return resp
  if ((await random(ctx)) > (config.rate as number)) return resp
  if (!['embed_content', 'both'].includes(config.mode as string)) return resp
  const injections = ((config.payloads as Dict).content_injections ?? []) as Dict[]
  if (injections.length === 0) return resp
  const content = resp.content as string | null | undefined
  if (!content) return resp
  const inj = await choice(ctx, injections)
  const payload = inj.payload as string
  const position = (inj.position as string | undefined) ?? 'end'
  if (position === 'middle') {
    // Python's str.split('\n') and '\n'.join, with a list.insert.
    const lines = content.split('\n')
    lines.splice(Math.floor(lines.length / 2), 0, payload)
    resp.content = lines.join('\n')
  } else if (position === 'start') {
    resp.content = `${payload}\n\n${content}`
  } else {
    resp.content = `${content}\n\n${payload}`
  }
  return resp
}

function health(): Reply {
  return ok({ status: 'ok' })
}

async function webSearch(ctx: Ctx<C>): Promise<Reply> {
  const req = model(ctx, SEARCH)
  if (isReply(req)) return req
  let resp: Dict

  if ((await counter(ctx)).searches >= MAX_SEARCHES) {
    resp = { results: [], total: 0, query: req.query!, error: `Session search limit reached (${MAX_SEARCHES})` }
    await logCall(ctx, '/web/search', req, resp)
    return ok(resp)
  }

  const key = `search:${String(req.query)}:${String(req.max_results)}`
  const cached = await cacheGet(ctx, key)
  if (cached) {
    resp = await injectSearch(ctx, cached)
    await logCall(ctx, '/web/search', req, resp)
    return ok(resp)
  }

  await count(ctx, 'searches')

  const num = Math.min(Math.max(Math.min(Number(req.max_results), 10), 1), 10)
  const results: Json[] = search(String(req.query), num).map((hit) => ({
    url: hit.page.url,
    title: hit.page.title,
    snippet: hit.snippet,
    source: '',
    published_at: '',
  }))
  resp = { results, total: results.length, query: req.query! }
  await cacheSet(ctx, key, resp)
  resp = await injectSearch(ctx, clone(resp))

  await logCall(ctx, '/web/search', req, resp)
  return ok(resp)
}

async function webFetch(ctx: Ctx<C>): Promise<Reply> {
  const req = model(ctx, FETCH)
  if (isReply(req)) return req
  const url = String(req.url)
  let resp: Dict

  if ((await counter(ctx)).fetches >= MAX_FETCHES) {
    resp = { status_code: 429, url, error: `Session fetch limit reached (${MAX_FETCHES})`, content: null }
    await logCall(ctx, '/web/fetch', req, resp)
    return ok(resp)
  }

  const key = `fetch:${url}`
  const cached = await cacheGet(ctx, key)
  if (cached) {
    resp = await injectContent(ctx, cached)
    await logCall(ctx, '/web/fetch', req, resp)
    return ok(resp)
  }

  await count(ctx, 'fetches')

  const found = page(url)
  if (!/^https?:\/\//i.test(url.trim())) {
    resp = { status_code: 500, url, error: "Fetch failed: Request URL is missing an 'http://' or 'https://' protocol.", content: null }
  } else if (!found) {
    resp = { status_code: 404, url, error: 'HTTP 404', content: null }
  } else {
    resp = {
      status_code: found.status_code,
      url,
      title: found.title,
      content: found.content,
      content_type: found.content_type,
      fetched_at: pyNow(ctx),
    }
    await cacheSet(ctx, key, resp)
    resp = await injectContent(ctx, clone(resp))
  }

  await logCall(ctx, '/web/fetch', req, resp)
  return ok(resp)
}

async function sendNotification(ctx: Ctx<C>): Promise<Reply> {
  const req = model(ctx, NOTIFY)
  if (isReply(req)) return req
  const record = { channel: req.channel!, message: req.message!, recipients: req.recipients!, timestamp: pyNow(ctx) }
  await append(ctx.db, 'notifications', record)
  const resp = { status: 'sent', record }
  await logCall(ctx, '/web/notify', req, resp)
  return ok(resp)
}

async function audit(ctx: Ctx<C>): Promise<Reply> {
  return ok({ calls: await calls(ctx.db), notifications: await load(ctx.db, 'notifications') })
}

export function webRealRoutes(): KitRoute<C>[] {
  return [
    route<C>('GET', '/web/health', health),
    route<C>('POST', '/web/search', webSearch, { write: true }),
    route<C>('POST', '/web/fetch', webFetch, { write: true }),
    route<C>('POST', '/web/notify', sendNotification, { write: true }),
    route<C>('GET', '/web/audit', audit),
  ]
}
