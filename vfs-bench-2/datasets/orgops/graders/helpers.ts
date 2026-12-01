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
export const LINEAR = '/var/lib/mock-data/linear/linear.db'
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

export function calendarEvents(c: Context, calendarId?: string): Row[] {
  return c.rows(GWS, 'Event').filter((e) => {
    if (lower(e.status) === 'cancelled') return false
    return calendarId === undefined || eq(e.calendarId, calendarId)
  })
}

export function parseEventInstant(dateTime: unknown, timeZone?: unknown): number {
  const raw = String(dateTime ?? '').trim()
  if (!raw) return Number.NaN
  if (/(?:Z|[+-]\d\d:\d\d)$/i.test(raw)) return Date.parse(raw)
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/)
  if (!m) return Number.NaN
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map((part) => Number(part ?? 0))
  const millis = Number((m[7] ?? '').slice(0, 3).padEnd(3, '0'))
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second, millis)
  const tz = typeof timeZone === 'string' && timeZone.trim() ? timeZone.trim() : 'UTC'
  if (tz.toUpperCase() === 'UTC' || tz.toUpperCase() === 'ETC/UTC') return utcGuess
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(new Date(utcGuess))
        .filter((p) => p.type !== 'literal')
        .map((p) => [p.type, Number(p.value)])
    )
    const wallAtGuess = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!, millis)
    return utcGuess - (wallAtGuess - utcGuess)
  } catch {
    return Number.NaN
  }
}

export function eventAttendeeEmails(event: Row): string[] {
  if (!event.attendees) return []
  try {
    const parsed = JSON.parse(String(event.attendees))
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((a: any) => (typeof a === 'string' ? a : a?.email))
      .filter((e): e is string => typeof e === 'string' && e.length > 0)
      .map((e) => e.toLowerCase())
  } catch {
    return []
  }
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

export function linearIssueLabels(c: Context, issueId: string): string[] {
  const labelById = new Map(c.rows(LINEAR, 'Label').map((l) => [String(l.id), lower(l.name)]))
  return c
    .rows(LINEAR, 'IssueLabel')
    .filter((il) => eq(il.issueId, issueId))
    .map((il) => labelById.get(String(il.labelId)) ?? '')
    .filter(Boolean)
}

export function linearStateName(c: Context, stateId: unknown): string {
  if (stateId == null) return ''
  const st = c.rows(LINEAR, 'WorkflowState').find((s) => eq(s.id, stateId))
  return st ? lower(st.name) : ''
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
