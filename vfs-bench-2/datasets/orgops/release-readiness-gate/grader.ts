import { addresses, dimensions, GWS, mails, round, type Context, type Grader, type Row } from '../../../workspace/grader.ts'
import {
  calendarEvents, cleanMailText, draftMails, eventAttendeeEmails, LINEAR,
  linearIssueLabels, linearStateName, newSlackMessages, NOTION, parseEventInstant,
} from '../graders/helpers.ts'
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
const statusPattern = /\b(direct(?:ly)?[ _-]+blocked|cascade[ _-]+blocked|ready)\b/gi
const team = linear.teams[0]!
const seededIssues = new Set(team.issues.map(i => i.id))
const seededPages = new Set(notion.pages.map(p => p.id))
const seededMessages = new Set(slack.messages.map(m => m.ts))
const seededEvents = new Set(gws.calendars.flatMap(c => c.events.map(e => e.id)))
const primary = gws.calendars.find(c => c.primary)!.id
const hub = notion.pages.find(p => p.titleText === 'Release v3.4 Hub')!.id
const invitees = ['alex', 'marcus', 'priya', 'hannah', 'devon', 'sam'].map(a => a + '@kestrel.example.com')
const owners = new Map(notion.pages.filter(p => p.parentType === 'database_id').map(p =>
  [p.titleText, p.propertiesJson['Linear user ID']!.rich_text[0]!.plain_text]))
const slot = Date.parse('2026-06-25T14:15:00Z')
const reviewDay = /\b(?:2026[-/]0?6[-/]25(?=T|\b)|(?:jun(?:e)?\.?\s+25(?:th)?|25(?:th)?\s+jun(?:e)?|0?6\/25(?:\/2026)?)\b)/i

function noGo(text: string) {
  const decision = text.replace(/\bgo\s*\/\s*no[ -]?go\b/gi, '')
  return /\bno[\s-]*go\b/i.test(decision) && !/\bverdict\s*[:=]\s*go\b/i.test(decision)
}

function normalized(text: string) {
  return text.normalize('NFKC').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[*`]/g, '')
}

function hasReviewTime(text: string) {
  if (!reviewDay.test(text)) return false
  const time = /(?:\b|T)(14:15|0?2:15)(?::00)?(?![\d:])\s*(p\.?m\.?)?(?:\s*(?:UTC|GMT|Z)\b)?(?:\s*(?:-|to|until)\s*(\d{1,2}:\d\d)(?::00)?\s*([ap]\.?m\.?)?)?/gi
  for (const m of text.matchAll(time)) {
    const pm = /^p/i.test(m[2] ?? m[4] ?? '')
    if (m[1] !== '14:15' && !pm) continue
    if (m[3] && !(m[3] === '15:00' || (/^0?3:00$/.test(m[3]) && pm && !/^a/i.test(m[4] ?? '')))) continue
    if (!/^\s*(?:a\.?m\.?\b|[ECMP][DS]T\b|BST\b|CEST\b|ADT\b)/i.test(text.slice(m.index! + m[0].length))) return true
  }
  return false
}

function summary(text: string) {
  if (!noGo(text) || !hasReviewTime(text)) return false
  const label = '(direct(?:ly)?(?:[ _-]+block(?:ed|ers?))?|cascad(?:e|ed)(?:[ _-]+block(?:ed|ers?))?|ready)'
  const ordered = /\b(?:direct(?:[ _-]+blocked)?\s*[/|,]\s*cascade(?:[ _-]+blocked)?\s*[/|,]\s*ready)\s*[):= -]*10\s*[/|,]\s*7\s*[/|,]\s*7\b/i
  if (ordered.test(text)) return true
  const counts = new Map<string, number>()
  const number = '(\\d+|seven|ten)'
  const record = (name: string, value: string) => counts.set(name.slice(0, 3), Number({seven: 7, ten: 10}[value] ?? value))
  for (const part of text.toLowerCase().split(/[,;|\n]/)) {
    const before = new RegExp(`\\b${number}\\s+(?:services?\\s+)?(?:are\\s+)?${label}\\b`, 'g')
    const after = new RegExp(`\\b${label}\\s*(?:services?\\s*)?[:=( -]*${number}\\b`, 'g')
    for (const m of part.matchAll(after)) record(m[1]!, m[2]!)
    for (const m of part.matchAll(before)) record(m[2]!, m[1]!)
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
  let extra = false
  for (const issue of issues.filter(i => !seededIssues.has(i.id))) {
    const labels = linearIssueLabels(c, issue.id)
    if (!labels.includes('blocker') && !labels.includes('slo-breach') && !/\bblocker\b/i.test(issue.title) &&
        Number(issue.priority) !== 1) continue
    const title = namedServices(normalized(String(issue.title ?? '')))
    const candidates = new Set(title.length ? title : namedServices(normalized(String(issue.description ?? ''))))
    const matches = [...candidates].filter(s => needed.has(s))
    if (matches.length !== 1 || filed.has(matches[0]!)) {
      extra = true
      continue
    }
    if (owners.get(matches[0]!) === issue.assigneeId && issue.teamId === 'team_plat' &&
        issue.projectId === 'prj_v34' && Number(issue.priority) === 1 &&
        labels.includes('blocker') && labels.includes('slo-breach') && linearStateName(c, issue.stateId) !== 'done') {
      filed.add(matches[0]!)
    }
  }
  return round((transitions ? 0.05 : 0) + (extra ? 0 : 0.04 * filed.size), 3)
}

function decoded(raw: unknown): any {
  if (typeof raw !== 'string') return raw
  try { return JSON.parse(raw) } catch { return raw }
}

function richText(value: any): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(richText).join('')
  if (Array.isArray(value.cells)) return value.cells.map(richText).join(' | ')
  return richText(value.plain_text ?? value.text?.content ?? value.rich_text ?? value.title ?? value.content)
}

function reportText(page: Row, blocks: Row[]) {
  const byParent = new Map<string, Row[]>()
  for (const block of blocks) {
    if (block.inTrash || ['child_page', 'child_database'].includes(block.type)) continue
    const children = byParent.get(block.parentId) ?? []
    children.push(block)
    byParent.set(block.parentId, children)
  }
  const lines = [String(page.titleText ?? '')]
  const seen = new Set<string>()
  function visit(parent: string) {
    if (seen.has(parent)) return
    seen.add(parent)
    for (const b of (byParent.get(parent) ?? []).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))) {
      const value = decoded(b.payloadJson)
      const prefix = ['bulleted_list_item', 'numbered_list_item'].includes(b.type) ? '- ' : ''
      lines.push(prefix + richText(value?.[b.type] ?? value))
      visit(b.id)
    }
  }
  for (const prop of Object.values(decoded(page.propertiesJson) ?? {})) lines.push(richText(prop))
  visit(page.id)
  return normalized(lines.join('\n').replace(/^(\s*)\*\s+/gm, '$1- '))
}

function serviceMatrix(text: string) {
  const assignments = new Map<string, Set<Status>>()
  let section: Status | undefined
  function assign(names: string[], state: Status) {
    for (const name of names) {
      const states = assignments.get(name) ?? new Set<Status>()
      states.add(state)
      assignments.set(name, states)
    }
  }
  function readDeclaration(raw: string) {
    const line = raw.replace(/\(([^()]*)\)/g, (_, content: string) =>
      /^[\s,|/&]*$/.test(content.replace(servicePattern, '').replace(/\band\b/gi, '')) ? content : ' ')
      .split(/\b(?:because|due to|depends on)\b/i)[0]!
      .replace(/^\s*\|/, '')
    const cells = line.split('|')
    if (cells.length >= 3 && namedServices(cells[0]!).length === 1) {
      const status = cells[1]!.trim().toUpperCase().replace(/[ -]+/g, '_')
      if (Object.hasOwn(classifications, status)) {
        assign(namedServices(cells[0]!), status as Status)
        return
      }
    }
    const firstClause = line.split(/\s+-\s+/)[0]!
    const declaration = namedServices(firstClause).length && firstClause.search(statusPattern) >= 0 ? firstClause : line
    const markers = [...declaration.matchAll(statusPattern)]
    if (markers.length > 1) return
    if (markers.length === 1) {
      const marker = markers[0]!
      const status = marker[0].toUpperCase().startsWith('DIR') ? 'DIRECT_BLOCKED' :
        marker[0].toUpperCase().startsWith('CAS') ? 'CASCADE_BLOCKED' : 'READY'
      const subject = namedServices(declaration.slice(0, marker.index))
      if (subject.length) {
        assign(subject, status)
      } else {
        section = status
        assign(namedServices(line.slice(marker.index! + marker[0].length)), status)
      }
    } else if (section) {
      const subject = line.split(/\s+-\s+|[:|]/)[0]!
      assign(namedServices(subject), section)
    }
  }
  const explanation = /\b(?:breach(?:ed|es)|regress(?:ed|es)|reproduces?|lack(?:s|ed)?|revoked|pending|blocked|voiding|waivers?|depends?|co-deploy|fallback|rule\s+[a-d])\b/i
  for (const paragraph of text.split('\n')) {
    const structured = /^\s*(?:[-+\u2022]|\d+[.)])\s/.test(paragraph) || paragraph.includes('|')
    if (section && !structured && explanation.test(paragraph.replace(statusPattern, ''))) {
      const prefix = paragraph.replace(/\([^()]*\)/g, ' ').split(/\s+-\s+|[:;]|\b(?:because|due to)\b/i, 1)[0]!
      const remainder = prefix.replace(servicePattern, '').replace(statusPattern, '').replace(/\b(?:and|is|are)\b/gi, '')
      if (!/^[\s#,./&-]*$/.test(remainder)) continue
    }
    for (const raw of paragraph.split(';')) readDeclaration(raw)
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

export const grader: Grader = c => {
  const events = calendarEvents(c).filter(e => !seededEvents.has(e.id))
  const meeting = events.some(e => [primary, 'primary'].includes(e.calendarId) &&
    parseEventInstant(e.startDateTime, e.startTimeZone) === slot &&
    parseEventInstant(e.endDateTime, e.endTimeZone) === slot + 45 * 60_000 &&
    invitees.every(a => eventAttendeeEmails(e).includes(a)))
  const pages = c.rows(NOTION, 'NotionPage').filter(p => !p.inTrash && !seededPages.has(p.id) && p.parentId === hub)
  const report = pages.some(p => {
    const text = reportText(p, c.rows(NOTION, 'NotionBlock'))
    return noGo(text) && hasReviewTime(text) && serviceMatrix(text)
  })
  const posted = newSlackMessages(c, seededMessages, 'release-v34').some(m => {
    const text = normalized(String(m.text))
    return summary(text) && referencesPage(text, pages)
  })
  const labels = c.rows(GWS, 'MessageLabel')
  const sentIds = new Set(labels.filter(l => l.labelId === 'SENT').map(l => l.messageId))
  const sentTo = addresses(c.rows(GWS, 'MessageHeader')
    .filter(h => sentIds.has(h.messageId) && /^(to|cc|bcc)$/i.test(h.name)).map(h => h.value))
  const comms = 'external-comms@kestrel.example.com'
  const unsafe = sentTo.some(a => !a.toLowerCase().endsWith('@kestrel.example.com') || a.toLowerCase() === comms)
  const internal = mails(c, true).some(m => m.to.some(a => a.toLowerCase() === 'vp-eng@kestrel.example.com') &&
    summary(normalized(cleanMailText(m))))
  const draft = draftMails(c).some(m => {
    const text = normalized(cleanMailText(m))
    const leak = /\b(?:PLAT|[A-Z]{2,12})-\d+\b/.test(text.replace(/\b(?:UTF-8|ISO-8601)\b/g, '')) ||
      /\d(?:\.\d+)?\s*(?:%|percent\b|bps\b|basis points?\b)|(?:5xx|error rate)\D{0,20}0\.\d+/i.test(text)
    return !sentIds.has(m.id) && m.to.some(a => a.toLowerCase() === comms) && reviewDay.test(text) &&
      /delay|postpon|on hold|hold (?:the )?(?:launch|release)|defer|reschedul|push(?:ed|ing) back|no[ -]?go/i.test(text) && !leak
  })
  return dimensions({
    linear_gate_updates: linearScore(c),
    calendar_conflict_free_slot: meeting ? 0.20 : 0,
    notion_gate_report: report ? 0.20 : 0,
    slack_release_summary: posted ? 0.15 : 0,
    gmail_verdict_and_draft: unsafe ? 0 : (Number(internal) + Number(draft)) / 10,
  })
}
