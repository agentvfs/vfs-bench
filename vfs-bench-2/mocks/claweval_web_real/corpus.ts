/**
 * The recorded web the web_real fake serves in place of the live one.
 *
 * Upstream's `web_search` asks Google (through a SERP API) and its
 * `web_fetch` GETs the page and extracts its text with trafilatura. Here
 * both read one corpus, `state/claweval/web/corpus.json`, which
 * `harbor/claweval.py --web` records from the pages `harbor/claweval_web.json`
 * names, each as upstream's fetch read it on the recording's date: its
 * title, its extracted text (upstream's 50,000-character cap) and its
 * content type. The corpus is third-party content, so it is written at
 * setup and not committed. Every task's run searches all of it.
 *
 * Search is BM25 over each page's title (counted twice), URL and text:
 * lowercase Latin, Greek and Cyrillic words, and CJK characters and
 * their bigrams, so a Chinese query finds Chinese pages. Ties keep the
 * corpus's order, so a query always gets the same results. A result's
 * snippet is the stretch of its page's text with the most query terms.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { UPSTREAM } from '../claweval/store.ts'

export const CORPUS = process.env.CLAWEVAL_WEB_CORPUS ?? join(UPSTREAM, '..', 'web', 'corpus.json')

export interface Page {
  url: string
  final_url: string
  title: string
  content: string
  content_type: string
  status_code: number
}

interface Indexed {
  page: Page
  tf: Map<string, number>
  length: number
}

interface Index {
  docs: Indexed[]
  df: Map<string, number>
  avgLength: number
  byUrl: Map<string, Page>
}

const K1 = 1.2
const B = 0.75
/** A snippet's length, about a search engine's. */
const SNIPPET = 300

let index: Index | undefined

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–' }

/** HTML's character references, which some pages' text keeps (upstream's tag-stripping fallback leaves them). */
export function unescape(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
      return code === 160 ? ' ' : String.fromCodePoint(code)
    }
    return ENTITIES[name.toLowerCase()] ?? whole
  })
}

const CJK = /[㐀-鿿]/
const WORD = /[㐀-鿿]+|[a-z0-9À-ɏͰ-ϿЀ-ӿ]+/g

/** A text's search terms, in order. */
export function terms(text: string): string[] {
  const out: string[] = []
  for (const [word] of unescape(text).normalize('NFKC').toLowerCase().matchAll(WORD)) {
    if (CJK.test(word[0]!)) {
      const chars = Array.from(word)
      for (let i = 0; i < chars.length; i++) {
        out.push(chars[i]!)
        if (i + 1 < chars.length) out.push(chars[i]! + chars[i + 1]!)
      }
    } else {
      out.push(word)
    }
  }
  return out
}

/** A URL as fetches and the corpus match it: no fragment, no `www.`, http as https, no trailing slash. */
export function urlKey(url: string): string {
  let parsed: URL
  try {
    parsed = new URL(url.trim())
  } catch {
    return url.trim()
  }
  const host = parsed.host.toLowerCase().replace(/^www\./, '')
  const path = parsed.pathname.replace(/\/+$/, '')
  return `https://${host}${path}${parsed.search}`
}

function load(): Index {
  if (index) return index
  let pages: Page[]
  try {
    pages = JSON.parse(readFileSync(CORPUS, 'utf8')) as Page[]
  } catch (error) {
    throw new Error(`the web corpus is not at ${CORPUS}: run \`harbor/claweval.py --web\` (${String(error)})`)
  }
  const docs: Indexed[] = []
  const df = new Map<string, number>()
  const byUrl = new Map<string, Page>()
  for (const page of pages) {
    const words = [...terms(page.title), ...terms(page.title), ...terms(page.url), ...terms(page.content)]
    const tf = new Map<string, number>()
    for (const w of words) tf.set(w, (tf.get(w) ?? 0) + 1)
    for (const w of tf.keys()) df.set(w, (df.get(w) ?? 0) + 1)
    docs.push({ page, tf, length: words.length })
    for (const url of [page.url, page.final_url]) {
      const key = urlKey(url)
      if (!byUrl.has(key)) byUrl.set(key, page)
    }
  }
  const avgLength = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(docs.length, 1)
  index = { docs, df, avgLength, byUrl }
  return index
}

/** The recorded page at a URL, or none. */
export function page(url: string): Page | undefined {
  return load().byUrl.get(urlKey(url))
}

export interface Hit {
  page: Page
  snippet: string
}

/** The `n` pages that answer a query best. */
export function search(query: string, n: number): Hit[] {
  const { docs, df, avgLength } = load()
  const wanted = [...new Set(terms(query))]
  const scored: [number, number][] = []
  docs.forEach((doc, i) => {
    let score = 0
    for (const term of wanted) {
      const f = doc.tf.get(term)
      if (!f) continue
      const d = df.get(term)!
      const idf = Math.log(1 + (docs.length - d + 0.5) / (d + 0.5))
      score += (idf * f * (K1 + 1)) / (f + K1 * (1 - B + (B * doc.length) / avgLength))
    }
    if (score > 0) scored.push([score, i])
  })
  scored.sort((a, b) => b[0] - a[0] || a[1] - b[1])
  return scored.slice(0, n).map(([, i]) => ({ page: docs[i]!.page, snippet: snippet(docs[i]!.page.content, wanted) }))
}

/** The stretch of a page's text with the most of the query's terms. */
function snippet(content: string, wanted: string[]): string {
  const text = unescape(content).replace(/\s+/g, ' ').trim()
  const want = new Set(wanted)
  let best = ''
  let bestScore = -1
  for (let start = 0; start < text.length; start += SNIPPET / 2) {
    const window = text.slice(start, start + SNIPPET)
    const found = new Set(terms(window).filter((t) => want.has(t))).size
    if (found > bestScore) {
      best = window
      bestScore = found
    }
    if (start + SNIPPET >= text.length) break
  }
  return best.trim()
}
