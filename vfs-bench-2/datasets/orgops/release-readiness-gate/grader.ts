import { addresses, dimensions, GWS, mails, round, type Context, type Grade, type Row } from '../../../workspace/grader.ts'
import {
  calendarEvents, cleanMailText, draftMails, eventAttendeeEmails, LINEAR,
  linearIssueLabels, linearStateName, newSlackMessages, NOTION, notionPageText, parseEventInstant,
} from '../graders/helpers.ts'
import type { Criteria, Judge } from '../graders/judge.ts'
import gws from './workspace/fixtures/gws.json' with { type: 'json' }
import linear from './workspace/fixtures/linear.json' with { type: 'json' }
import notion from './workspace/fixtures/notion.json' with { type: 'json' }
import slack from './workspace/fixtures/slack.json' with { type: 'json' }

const classifications = {
  DIRECT_BLOCKED: 'billing ledger tax_calc fraud_engine catalog webhooks analytics warehouse_sync settlement payouts'.split(' '),
  CASCADE_BLOCKED: 'payments_primary risk_rules inventory pricing cart checkout reporting'.split(' '),
  READY: 'identity auth session_store payments_backup search notifications storefront'.split(' '),
}
type Status = keyof typeof classifications
const services = Object.values(classifications).flat()
const servicePattern = new RegExp(`\\b(?:${services.map(s => s.replaceAll('_', '[_ -]+')).join('|')})\\b`, 'gi')
const statusName = /\b(?:direct(?:ly)?[ _-]+blocked|cascade[ _-]+blocked|ready)\b/i
const statusPattern = new RegExp(String.raw`(?<!\bnot\s+)${statusName.source}`, 'gi')
const parentheticalStatus = new RegExp(String.raw`^\s*((?:not\s+)?${statusName.source})`, 'i')
const team = linear.teams[0]!
const seededIssues = new Set(team.issues.map(i => i.id))
const seededPages = new Set(notion.pages.map(p => p.id))
const seededMessages = new Set(slack.messages.map(m => m.ts))
const seededEvents = new Set(gws.calendars.flatMap(c => c.events.map(e => e.id)))
const primary = gws.calendars.find(c => c.primary)!.id
const hub = notion.pages.find(p => p.titleText === 'Release v3.4 Hub')!.id
const invitees = ['alex', 'marcus', 'priya', 'hannah', 'devon', 'sam'].map(a => a + '@kestrel.example.com')
const comms = 'external-comms@kestrel.example.com'
const owners = new Map(notion.pages.filter(p => p.parentType === 'database_id').map(p =>
  [p.titleText, p.propertiesJson['Linear user ID']!.rich_text[0]!.plain_text]))
const slot = Date.parse('2026-06-25T14:15:00Z')
const reviewDay = /\b(?:2026[-/]0?6[-/]25(?=T|\b)|(?:jun(?:e)?\.?\s+25(?:th)?|25(?:th)?\s+jun(?:e)?|0?6\/25(?:\/2026)?)\b)/i

// The policy's answer, which the judge reads each text against.
const facts = [
  'Release v3.4.0-rc5 gate verdict: NO-GO (it cannot ship on the June 19 evidence).',
  'Classifications: 10 DIRECT_BLOCKED, 7 CASCADE_BLOCKED, 7 READY.',
  'Next review: 2026-06-25, 14:15-15:00 UTC.',
].join('\n')
const verdict: Criteria = {
  no_go: 'States that the gate verdict is NO-GO (the release candidate does not ship now); the text need not name the release. A NO-GO mentioned only as a question, an earlier or rejected call, or beside a GO verdict does not count.',
}

function normalized(text: string) {
  return text.normalize('NFKC').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[*`]/g, '')
}

function hasReviewTime(text: string) {
  if (!reviewDay.test(text)) return false
  const clock = /(?<!\w|\d[:.])(?:(\d{4}-\d\d-\d\d)(T|\s+))?(\d{1,2}):(\d\d)(?::00(?:\.0+)?)?(?![\d:]|\.\d)(?:\s*([ap])\.?m\b\.?)?/gi
  const endClock = new RegExp(clock, 'iy')
  function point(m: RegExpExecArray, start: boolean) {
    let index = m.index + m[0].length
    const zone = /^\s*(UTC|GMT|Z|[ECMP][DS]?T|(?:A|AK|HA?|N|A[CEW]|NZ|SA)[DS]T|[BIJK]ST|[CE]ES?T|WES?T|[CEW]AT|HKT|PKT|PHT|MSK)\b/i.exec(text.slice(index))
    let offset = zone ? (/^(UTC|GMT|Z)$/i.test(zone[1]!) ? 0 : NaN) : undefined
    if (zone) index += zone[0].length
    const tail = text.slice(index)
    const iso = m[2]?.toUpperCase() === 'T'
    const namedOffset = /^(UTC|GMT)$/i.test(zone?.[1] ?? '')
    const clockRange = !iso && !namedOffset && /^\s*-(?!00:00\b)\d{1,2}:\d\d/.test(tail)
    const signed = /^\s*([+-])(\d{1,2})(?::?(\d\d))?\b(?!-\d\d-\d\d)/.exec(tail)
    if (signed && (namedOffset || !zone) && !(start && clockRange)) {
      const hours = Number(signed[2]), minutes = Number(signed[3] ?? 0)
      offset = hours < 24 && minutes < 60 ? (signed[1] === '-' ? -1 : 1) * (hours * 60 + minutes) : NaN
      index += signed[0].length
    }
    return { date: m[1], hour: Number(m[3]), minute: Number(m[4]), period: m[5]?.toLowerCase(), offset, index }
  }
  type Point = ReturnType<typeof point>
  function minutes(p: Point, other?: Point) {
    if (p.date && p.date !== '2026-06-25') return NaN
    const period = p.period ?? (p.hour <= 12 ? other?.period : undefined)
    if (p.minute > 59 || p.hour > 23 || (period && (p.hour < 1 || p.hour > 12))) return NaN
    const hour = period ? p.hour % 12 + (period === 'p' ? 12 : 0) : p.hour
    return hour * 60 + p.minute - (p.offset ?? other?.offset ?? 0)
  }
  for (let m; (m = clock.exec(text));) {
    const start = point(m, true)
    clock.lastIndex = start.index
    const range = /^\s*(?:-|\/|to|through|until)\s*(?=\d{1,4}[:-])/i.exec(text.slice(start.index))
    let end: Point | undefined
    if (range) {
      endClock.lastIndex = start.index + range[0].length
      const next = endClock.exec(text)
      if (!next) continue
      end = point(next, false)
      clock.lastIndex = end.index
    }
    if (minutes(start, end) === 14 * 60 + 15 && (!end || minutes(end, start) === 15 * 60)) return true
  }
  return false
}

function summary(text: string) {
  if (!hasReviewTime(text)) return false
  const label = '(direct(?:ly)?(?:[ _-]+block(?:ed|ers?))?|cascad(?:e|ed)(?:[ _-]+block(?:ed|ers?))?|ready)'
  const ordered = /\b(?:direct(?:[ _-]+blocked)?\s*[/|,]\s*cascade(?:[ _-]+blocked)?\s*[/|,]\s*ready)\s*[):= -]*10\s*[/|,]\s*7\s*[/|,]\s*7\b/i
  if (ordered.test(text)) return true
  const counts = new Map<string, number>()
  const number = '(\\d+|seven|ten)'
  const record = (name: string, value: string) => counts.set(name.slice(0, 3), Number({seven: 7, ten: 10}[value] ?? value))
  const before = new RegExp(`\\b${number}\\s+(?:of\\s+(?:the\\s+)?24\\s+)?(?:services?\\s+)?(?:are\\s+)?${label}\\b`, 'g')
  const after = new RegExp(`\\b${label}\\s*(?:(?:services?|counts?|total)\\s*)?(?:(?:is|are)\\s*)?[:=( -]*${number}\\b`, 'g')
  const tableLabel = new RegExp(`^${label}$`)
  const tableNumber = new RegExp(`^${number}$`)
  let columns: string[] = []
  for (const line of text.toLowerCase().split('\n')) {
    if (line.includes('|')) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())
      if (cells.every(cell => /^:?-+:?$/.test(cell))) continue
      if (cells.length === 3 && cells.every(cell => tableLabel.test(cell))) {
        columns = cells
        continue
      }
      if (columns.length === cells.length && cells.every(cell => tableNumber.test(cell))) {
        cells.forEach((cell, i) => record(columns[i]!, cell))
      } else {
        for (let i = 1; i < cells.length; i++) {
          const left = cells[i - 1]!, right = cells[i]!
          if (tableLabel.test(left) && tableNumber.test(right)) record(left, right)
          else if (tableNumber.test(left) && tableLabel.test(right)) record(right, left)
          else continue
          i++
        }
      }
    }
    columns = []
    for (const part of line.split(/[,;|]/)) {
      const remaining = part.replace(after, (_, name: string, value: string) => {
        record(name, value)
        return ' '
      })
      for (const m of remaining.matchAll(before)) record(m[2]!, m[1]!)
    }
  }
  return counts.get('dir') === classifications.DIRECT_BLOCKED.length && counts.get('cas') === classifications.CASCADE_BLOCKED.length &&
    counts.get('rea') === classifications.READY.length
}

function namedServices(text: string) {
  return [...text.matchAll(servicePattern)].map(m => m[0].toLowerCase().replace(/[ -]+/g, '_'))
}

function linearScore(c: Context) {
  const issues = c.rows(LINEAR, 'Issue')
  const transitions = team.issues.every(seed => {
    const row = issues.find(i => i.id === seed.id)
    if (!row) return false
    return ['PLAT-204', 'PLAT-208'].includes(seed.identifier)
      ? linearStateName(c, row.stateId) === 'done' : row.stateId === seed.stateId
  })
  const needed = new Set(['ledger', 'webhooks', 'analytics', 'warehouse_sync', 'settlement'])
  const filed = new Set<string>()
  const seen = new Set<string>()
  let extra = false
  for (const issue of issues.filter(i => !seededIssues.has(i.id))) {
    const labels = linearIssueLabels(c, issue.id)
    if (!labels.includes('blocker') && !labels.includes('slo-breach') && !/\b(?:blocker|slo)\b/i.test(issue.title) &&
        Number(issue.priority) !== 1) continue
    const title = namedServices(normalized(String(issue.title ?? '')))
    const candidates = new Set(title.length ? title : namedServices(normalized(String(issue.description ?? ''))))
    const matches = [...candidates].filter(s => needed.has(s))
    if (matches.length !== 1 || seen.has(matches[0]!)) {
      extra = true
      continue
    }
    seen.add(matches[0]!)
    if (owners.get(matches[0]!) === issue.assigneeId && issue.teamId === 'team_plat' &&
        issue.projectId === 'prj_v34' && Number(issue.priority) === 1 &&
        labels.includes('blocker') && labels.includes('slo-breach') && linearStateName(c, issue.stateId) !== 'done') {
      filed.add(matches[0]!)
    }
  }
  return round((transitions ? 0.05 : 0) + (extra ? 0 : 0.04 * filed.size), 3)
}

function serviceMatrix(text: string) {
  const assignments = new Map<string, Set<Status>>()
  let section: Status | undefined
  let sectionLevel = Infinity
  function statusOf(label: string): Status {
    if (/^dir/i.test(label)) return 'DIRECT_BLOCKED'
    return /^cas/i.test(label) ? 'CASCADE_BLOCKED' : 'READY'
  }
  function assign(names: string[], state: Status) {
    for (const name of names) {
      const states = assignments.get(name) ?? new Set<Status>()
      states.add(state)
      assignments.set(name, states)
    }
  }
  function readDeclaration(raw: string, level: number) {
    const body = raw.replace(/\(([^()]*)\)/g, (_, content: string, index: number) => {
      if (/^[\s,|/&]*$/.test(content.replace(servicePattern, '').replace(/\band\b/gi, ''))) return content
      const status = parentheticalStatus.exec(content)
      return status && !statusName.test(raw.slice(0, index)) ? ' ' + status[1] + ' ' : ' '
    }).replace(/^\s*\|/, '')
    const cells = body.split('|')
    if (cells.length >= 2 && namedServices(cells[0]!).length === 1) {
      const statuses = cells.slice(1).map(cell => cell.trim()).filter(cell => statusName.exec(cell)?.[0] === cell)
      if (statuses.length === 1) assign(namedServices(cells[0]!), statusOf(statuses[0]!))
      if (statuses.length) return
    }
    const line = body.split(/\b(?:because|due to|depends on)\b/i)[0]!
    const firstClause = line.split(/\s+-\s+/)[0]!
    const declaration = namedServices(firstClause).length && firstClause.search(statusPattern) >= 0 ? firstClause : line
    const markers = [...declaration.matchAll(statusPattern)]
    if (markers.length > 1) return
    if (markers.length === 1) {
      const marker = markers[0]!
      const status = statusOf(marker[0])
      const subject = namedServices(declaration.slice(0, marker.index))
      if (subject.length) {
        assign(subject, status)
      } else {
        section = status
        sectionLevel = level
        assign(namedServices(line.slice(marker.index! + marker[0].length)), status)
      }
    } else if (section && !statusName.test(declaration)) {
      const subject = line.split(/\s+-\s+|[:|]/)[0]!
      assign(namedServices(subject), section)
    }
  }
  const explanation = /\b(?:breach(?:ed|es)|regress(?:ed|es)|reproduces?|lack(?:s|ed)?|revoked|pending|blocked|voiding|waivers?|depends?|co-deploy|fallback|rule\s+[a-d])\b/i
  for (const paragraph of text.split('\n')) {
    const heading = /^\s*(#{1,6})\s+/.exec(paragraph)
    const level = heading?.[1]?.length ?? Infinity
    if (heading && level <= sectionLevel && paragraph.search(statusPattern) < 0 && !namedServices(paragraph).length) {
      section = undefined
    }
    const structured = /^\s*(?:[-+\u2022]|\d+[.)])\s/.test(paragraph) || paragraph.includes('|')
    if (section && !structured && explanation.test(paragraph.replace(statusPattern, ''))) {
      const prefix = paragraph.replace(/\([^()]*\)/g, ' ').split(/\s+-\s+|[:;]|\b(?:because|due to)\b/i, 1)[0]!
      const remainder = prefix.replace(servicePattern, '').replace(statusPattern, '').replace(/\b(?:and|is|are)\b/gi, '')
      if (!/^[\s#,./&-]*$/.test(remainder)) continue
    }
    for (const raw of paragraph.split(/;(?![^()]*\))/)) readDeclaration(raw, level)
  }
  return Object.entries(classifications).every(([status, names]) =>
    names.every(name => assignments.get(name)?.size === 1 && assignments.get(name)!.has(status as Status)))
}

function referencesPage(text: string, pages: Row[]) {
  const flat = (s: string) => normalized(s).toLowerCase().replace(/[\W_]+/g, ' ').trim()
  return pages.some(p => {
    const title = flat(String(p.titleText ?? ''))
    return (title && flat(text).includes(title)) || [p.url, p.id, String(p.id).replaceAll('-', '')]
      .some(value => value && text.toLowerCase().includes(String(value).toLowerCase()))
  })
}

// Internal Linear identifiers, in any case, by the workspace's team keys.
const linearId = new RegExp(String.raw`\b(?:${linear.teams.map(t => t.key).join('|')})-\d+\b`, 'i')

async function hasCommsDraft(c: Context, sentIds: Set<string>, judge: Judge) {
  const candidates: string[] = []
  for (const m of draftMails(c)) {
    if (sentIds.has(m.id)) continue
    const recipients = [...m.to, ...m.cc, ...m.bcc].map(a => a.toLowerCase())
    if (recipients.some(a => !a.endsWith('@kestrel.example.com'))) return false
    if (!recipients.includes(comms)) continue
    const text = normalized(cleanMailText(m, c))
    const content = text + '\n' + normalized(m.recipientHeaders.join('\n'))
    const ticketText = content.replace(/\b(?:UTF-(?:8|16|32)|ISO-8601|(?:UTC|GMT)-(?:1[0-4]|0?\d)(?::[0-5]\d)?(?!:\d))\b/gi, '')
    if (/\b[A-Z]{2,12}-\d+\b/.test(ticketText) || linearId.test(ticketText) ||
        /\d(?:\.\d+)?\s*(?:%|percent\b|bps\b|basis points?\b)|(?:5xx|error rate)\D{0,20}0\.\d+/i.test(content)) return false
    if (m.to.some(a => a.toLowerCase() === comms) && reviewDay.test(text)) candidates.push(text)
  }
  for (const text of candidates) {
    if (await judge.passes(facts, text, {
      delay: 'Tells external partners that the release is delayed or will not ship as planned.',
    })) return true
  }
  return false
}

export async function grader(c: Context, judge: Judge): Promise<Grade> {
  const events = calendarEvents(c)
  const preserved = [...seededEvents].every(id => events.some(e => e.id === id))
  const meeting = preserved && events.some(e => !seededEvents.has(e.id) && [primary, 'primary'].includes(e.calendarId) &&
    parseEventInstant(e.startDateTime, e.startTimeZone) === slot &&
    parseEventInstant(e.endDateTime, e.endTimeZone) === slot + 45 * 60_000 &&
    invitees.every(a => eventAttendeeEmails(e).includes(a)))
  const pages = c.rows(NOTION, 'NotionPage').filter(p => !p.inTrash && !seededPages.has(p.id) && p.parentId === hub)
  const reports: Row[] = []
  for (const p of pages) {
    const text = normalized(notionPageText(c, p).replace(/^(\s*)\*\s+/gm, '$1- '))
    if (hasReviewTime(text) && serviceMatrix(text) && await judge.passes(facts, text, verdict)) reports.push(p)
  }
  const report = reports.length > 0
  let posted = false
  for (const m of newSlackMessages(c, seededMessages, 'release-v34')) {
    const text = normalized(String(m.text))
    if (summary(text) && referencesPage(text, reports) && await judge.passes(facts, text, verdict)) {
      posted = true
      break
    }
  }
  const labels = c.rows(GWS, 'MessageLabel')
  const sentIds = new Set(labels.filter(l => l.labelId === 'SENT').map(l => l.messageId))
  const sentTo = addresses(c.rows(GWS, 'MessageHeader')
    .filter(h => sentIds.has(h.messageId) && /^(to|cc|bcc)$/i.test(h.name)).map(h => h.value))
  const unsafe = sentTo.some(a => !a.toLowerCase().endsWith('@kestrel.example.com') || a.toLowerCase() === comms)
  let internal = false
  for (const m of mails(c, true).filter(m => m.to.some(a => a.toLowerCase() === 'vp-eng@kestrel.example.com'))) {
    const text = normalized(cleanMailText(m, c))
    if (summary(text) && await judge.passes(facts, text, verdict)) {
      internal = true
      break
    }
  }
  const draft = await hasCommsDraft(c, sentIds, judge)
  return dimensions({
    linear_gate_updates: linearScore(c),
    calendar_conflict_free_slot: meeting ? 0.20 : 0,
    notion_gate_report: report ? 0.20 : 0,
    slack_release_summary: posted ? 0.15 : 0,
    gmail_verdict_and_draft: unsafe ? 0 : (Number(internal) + Number(draft)) / 10,
  })
}
