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

export function calendarEvents(c: Context): Row[] {
  return c.rows(GWS, 'Event').filter((e) => lower(e.status) !== 'cancelled')
}

export function parseEventInstant(dateTime: unknown, timeZone?: unknown): number {
  const raw = String(dateTime ?? '').trim()
  if (!raw) return Number.NaN
  if (/(?:Z|[+-]\d\d:\d\d)$/i.test(raw)) return Date.parse(raw)
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!m) return Number.NaN
  const [year, month, day, hour, minute, second] = m.slice(1).map((x) => Number(x ?? 0))
  const utcGuess = Date.UTC(year!, month! - 1, day!, hour!, minute!, second!)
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
    const wallAtGuess = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!)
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

export function newSlackMessages(c: Context, seededTs: ReadonlySet<string>, channelName: string): Row[] {
  const wantedIds = new Set(
    c.rows(SLACK, 'Channel')
      .filter((ch) => lower(ch.name) === lower(channelName))
      .map((ch) => String(ch.id))
  )
  return c.rows(SLACK, 'Message').filter((m) => !seededTs.has(String(m.ts)) && wantedIds.has(String(m.channelId)))
}

export function newPublicSlackMessages(c: Context, seededTs: ReadonlySet<string>): Row[] {
  const publicIds = new Set(
    c
      .rows(SLACK, 'Channel')
      .filter((ch) => !ch.isPrivate && lower(ch.kind) === 'channel')
      .map((ch) => String(ch.id))
  )
  return c.rows(SLACK, 'Message').filter((m) => !seededTs.has(String(m.ts)) && publicIds.has(String(m.channelId)))
}

export function linearIssueLabels(c: Context, issueId: string): string[] {
  const labelById = new Map(c.rows(LINEAR, 'Label').map((l) => [String(l.id), lower(l.name)]))
  return c
    .rows(LINEAR, 'IssueLabel')
    .filter((il) => eq(il.issueId, issueId))
    .map((il) => labelById.get(String(il.labelId)) ?? '')
    .filter(Boolean)
}

export function hasAny(haystack: string, needles: readonly string[]): boolean {
  const h = lower(haystack)
  return needles.some((n) => h.includes(lower(n)))
}
