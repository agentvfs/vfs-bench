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

function decodeHexRun(seq: string): string {
  return Buffer.from(seq.replaceAll('=', ''), 'hex').toString('utf8')
}

function decodeQuotedPrintable(raw: string): string {
  return raw.replace(/=\r?\n/g, '').replace(/(?:=[0-9A-Fa-f]{2})+/g, decodeHexRun)
}

function decodeSafeQuotedPrintable(raw: string): string {
  const escapes = /=3[Dd]|=(?:20|09)(?=\r?$)|(?<=[A-Za-z.,;:])=20(?=[A-Za-z])|(?:=[C-Fc-f][0-9A-Fa-f])(?:=[89ABab][0-9A-Fa-f])+/gm
  return raw.replace(/=\r?\n/g, '').replace(escapes, (seq) => {
    const decoded = decodeHexRun(seq)
    return decoded.includes('\uFFFD') ? seq : decoded
  })
}

export function cleanMailText(m: Mail, c?: Context): string {
  const encoding = c?.rows(GWS, 'MessageHeader').find(
    (h) => eq(h.messageId, m.id) && lower(h.name) === 'content-transfer-encoding'
  )
  let body = m.body
  if (!encoding) body = decodeSafeQuotedPrintable(body)
  else if (lower(encoding.value).trim() === 'quoted-printable') body = decodeQuotedPrintable(body)
  return `${m.subject}\n${body}`
}

export type DraftMail = Mail & { cc: string[]; bcc: string[]; recipientHeaders: string[] }

export function draftMails(c: Context): DraftMail[] {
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
      const values = (...names: string[]) => headers
        .filter((h) => names.includes(lower(h.name)))
        .map((h) => String(h.value ?? ''))
      return {
        id: String(r.id),
        to: addresses(values('to')),
        cc: addresses(values('cc')),
        bcc: addresses(values('bcc')),
        recipientHeaders: values('to', 'cc', 'bcc'),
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

export function newSlackMessages(c: Context, seededTs: ReadonlySet<string>, channelName?: string): Row[] {
  const channels = c.rows(SLACK, 'Channel')
  const wantedIds =
    channelName === undefined
      ? null
      : new Set(channels.filter((ch) => lower(ch.name) === lower(channelName)).map((ch) => String(ch.id)))
  return c.rows(SLACK, 'Message').filter((m) => {
    if (seededTs.has(String(m.ts))) return false
    if (wantedIds !== null && !wantedIds.has(String(m.channelId))) return false
    return true
  })
}

function parseNotionJson(raw: unknown): any {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

function notionText(value: any): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(notionText).join('')
  if (!value || typeof value !== 'object') return ''
  if (Array.isArray(value.cells)) return value.cells.map(notionText).join(' | ')
  return notionText(value.plain_text ?? value.text?.content ?? value.rich_text ?? value.title ?? value.content)
}

const blockPrefixes: Record<string, string> = {
  heading_1: '# ',
  heading_2: '## ',
  heading_3: '### ',
  bulleted_list_item: '- ',
  numbered_list_item: '- ',
}

export function notionPageText(c: Context, page: Row): string {
  const props = parseNotionJson(page.propertiesJson)
  const properties = typeof props === 'string' ? [props] : Object.values(props ?? {})
  const parts = [String(page.titleText ?? ''), ...properties.map(notionText)]
  const childrenByParent = new Map<string, Row[]>()
  for (const b of c.rows(NOTION, 'NotionBlock')) {
    if (b.inTrash || ['child_page', 'child_database'].includes(lower(b.type))) continue
    const pid = String(b.parentId ?? '')
    const list = childrenByParent.get(pid)
    if (list) list.push(b)
    else childrenByParent.set(pid, [b])
  }
  const seen = new Set([String(page.id)])
  function visit(parent: string) {
    const children = childrenByParent.get(parent) ?? []
    children.sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    for (const child of children) {
      const id = String(child.id ?? '')
      if (id && seen.has(id)) continue
      const type = lower(child.type)
      const payload = parseNotionJson(child.payloadJson)
      const body = notionText(payload?.[type] ?? payload)
      if (body) parts.push((blockPrefixes[type] ?? '') + body)
      if (id) {
        seen.add(id)
        visit(id)
      }
    }
  }
  visit(String(page.id))
  return parts.filter(Boolean).join('\n')
}

export function hasNumber(haystack: string, value: number): boolean {
  const sign = value > 0 ? String.raw`(?<!(?:^|\W)-\$?)` : ''
  const start = `(?<![0-9.,])${sign}`
  if (Number.isInteger(value)) {
    const plain = String(value)
    const grouped = plain.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    const alt = grouped === plain ? plain : `(?:${plain}|${grouped})`
    return new RegExp(`${start}${alt}(?:\\.0+)?(?![0-9]|[.,][0-9])`).test(haystack)
  }
  const [intPart, decPart] = value.toFixed(2).split('.')
  const grouped = intPart!.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const intAlt = grouped === intPart ? intPart! : `(?:${intPart}|${grouped})`
  const decPat = decPart!.endsWith('0') ? `${decPart![0]}0?` : decPart!
  return new RegExp(`${start}${intAlt}\\.${decPat}(?![0-9])`).test(haystack)
}
