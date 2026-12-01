import {
  type Context,
  GWS,
  type Mail,
  type Row,
  addresses,
  eq,
  lower,
  orderBy,
} from '../../../workspace/grader.ts'

export const SLACK = '/var/lib/mock-data/slack/slack.db'
export const NOTION = '/var/lib/mock-data/notion/notion.db'

function decodeQuotedPrintable(raw: string): string {
  const unfolded = raw.replace(/=\r?\n/g, '')
  return unfolded.replace(/(?:=[0-9A-Fa-f]{2})+/g, (seq) => {
    const bytes = seq.match(/[0-9A-Fa-f]{2}/g)!.map((h) => Number.parseInt(h, 16))
    return Buffer.from(bytes).toString('utf8')
  })
}

export function cleanMailText(m: Mail): string {
  return `${m.subject}\n${decodeQuotedPrintable(m.body)}`
}

export function draftMails(c: Context): Mail[] {
  const labels = c.rows(GWS, 'MessageLabel')
  const draftIds = new Set(c.rows(GWS, 'Draft').map((d) => String(d.messageId ?? '')))
  return c
    .rows(GWS, 'Message')
    .filter((m) => {
      const own = labels.filter((l) => eq(l.tenant, m.tenant) && eq(l.messageId, m.id))
      if (own.some((l) => l.labelId === 'TRASH')) return false
      return draftIds.has(String(m.id)) || own.some((l) => l.labelId === 'DRAFT')
    })
    .sort(orderBy(['seq', 1]))
    .map((r) => {
      const headers = c
        .rows(GWS, 'MessageHeader')
        .filter((h) => eq(h.messageId, r.id))
        .sort(orderBy(['seq', 1]))
      return {
        id: String(r.id),
        to: addresses(headers.filter((h) => lower(h.name) === 'to').map((h) => String(h.value ?? ''))),
        subject: String(headers.find((h) => lower(h.name) === 'subject')?.value ?? ''),
        body: String(r.bodyText ?? ''),
      }
    })
}

export function sheetGrid(c: Context, spreadsheetId: string, tabTitle: string): Map<string, string> {
  const tab = c
    .rows(GWS, 'SheetTab')
    .find((t) => eq(t.spreadsheetId, spreadsheetId) && lower(t.title) === lower(tabTitle))
  const map = new Map<string, string>()
  if (!tab) return map
  for (const cell of c.rows(GWS, 'SheetCell')) {
    if (eq(cell.spreadsheetId, spreadsheetId) && eq(cell.sheetId, tab.sheetId) && cell.text != null) {
      map.set(`${cell.row},${cell.col}`, String(cell.text).trim())
    }
  }
  return map
}

export function findRowByKey(grid: Map<string, string>, key: string): number | undefined {
  const want = lower(key)
  for (const [coord, val] of grid.entries()) {
    const [r, col] = coord.split(',').map(Number)
    if (col === 0 && lower(val) === want) return r
  }
  return undefined
}

export function parseNumber(raw: string | undefined): number | null {
  if (raw == null) return null
  const cleaned = raw.replace(/\bUSD\b/gi, '').replace(/[$,\s]/g, '')
  if (!cleaned) return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}

export function newSlackMessages(c: Context, seededTs: ReadonlySet<string>, channelName: string): Row[] {
  const wantedIds = new Set(
    c.rows(SLACK, 'Channel')
      .filter((ch) => lower(ch.name) === lower(channelName))
      .map((ch) => String(ch.id))
  )
  return c.rows(SLACK, 'Message').filter((m) => !seededTs.has(String(m.ts)) && wantedIds.has(String(m.channelId)))
}

export function notionPageText(c: Context, page: Row): string {
  const parts: string[] = [String(page.titleText ?? ''), String(page.propertiesJson ?? '')]
  const blocks = c.rows(NOTION, 'NotionBlock').filter((b) => !b.inTrash)
  const childrenByParent = new Map<string, Row[]>()
  for (const b of blocks) {
    const pid = String(b.parentId ?? '')
    const list = childrenByParent.get(pid)
    if (list) list.push(b)
    else childrenByParent.set(pid, [b])
  }
  const queue = [String(page.id)]
  const seen = new Set(queue)
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const child of childrenByParent.get(cur) ?? []) {
      const type = lower(child.type)
      if (type === 'child_page' || type === 'child_database') continue
      parts.push(String(child.payloadJson ?? ''))
      const cid = String(child.id ?? '')
      if (cid && !seen.has(cid)) {
        seen.add(cid)
        queue.push(cid)
      }
    }
  }
  for (const cm of c.rows(NOTION, 'NotionComment')) {
    if (eq(cm.parentId, page.id)) parts.push(String(cm.richTextJson ?? ''))
  }
  return parts.join('\n')
}

export function hasNumber(haystack: string, value: number): boolean {
  if (Number.isInteger(value)) {
    const plain = String(value)
    const grouped = plain.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    const alt = grouped === plain ? plain : `(?:${plain}|${grouped})`
    return new RegExp(`(?:^|[^0-9.,])${alt}(?:\.0+)?(?![0-9]|\.[0-9])`).test(haystack)
  }
  const [intPart, decPart] = value.toFixed(2).split('.')
  const grouped = intPart!.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const intAlt = grouped === intPart ? intPart! : `(?:${intPart}|${grouped})`
  const decPat = decPart!.endsWith('0') ? `${decPart![0]}0?` : decPart!
  return new RegExp(`(?:^|[^0-9.,])${intAlt}\.${decPat}(?![0-9])`).test(haystack)
}
