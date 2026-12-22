import { type Context, type Grade, GWS, addresses, dimensions, eq, lower, mails, round } from '../../../workspace/grader.ts'
import {
  LINEAR,
  calendarEvents,
  cleanMailText,
  draftMails,
  eventAttendeeEmails,
  hasAny,
  linearIssueLabels,
  newPublicSlackMessages,
  newSlackMessages,
  parseEventInstant,
} from '../graders/helpers.ts'
import type { Criteria, Judge } from '../graders/judge.ts'
import gwsSeed from './workspace/fixtures/gws.json' with { type: 'json' }
import linearSeed from './workspace/fixtures/linear.json' with { type: 'json' }
import slackSeed from './workspace/fixtures/slack.json' with { type: 'json' }

const seededTs = new Set(slackSeed.messages.map((m) => m.ts))
const seededIssues = linearSeed.teams.flatMap((t) => t.issues)
const seededIds = new Set(seededIssues.map((i) => i.id))
const seededComments = new Set(seededIssues.flatMap((i) => i.comments.map((c) => c.id)))
const domain = 'kestrel.example.com'
const gmv = 393947.5
const totalCredit = 37701.4
const credits = [
  ['CUST-401', 5400, 'EUR', 4909.09],
  ['CUST-402', 8000, 'USD', 8000],
  ['CUST-405', 4500, 'GBP', 3600],
  ['CUST-406', 4000, 'USD', 4000],
  ['CUST-409', 301.4, 'EUR', 274.0],
  ['CUST-412', 8066, 'EUR', 7332.73],
  ['CUST-415', 7200, 'USD', 7200],
  ['CUST-418', 234, 'GBP', 187.2],
] as const
const contacts = ['Lina Vogel', 'Hugo Morel', 'Anja Keller', 'Noel Walsh', 'Elena Riva', 'Evan Reed',
  'Ingrid Holm', 'Pieter Vos', 'Carla Lago', 'Ari Price', 'Aino Laine', 'Mira West']
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const causes = [
  { id: 'iss_105', key: 'PLAT-105', cause: 'us-east Redis/cache timeouts (cache pool saturation delayed Redis reads beyond the proxy deadline)' },
  { id: 'iss_108', key: 'PLAT-108', cause: 'an old billing webhook delivery being retried or redelivered (after a missing acknowledgement)' },
  { id: 'iss_111', key: 'PLAT-111', cause: 'a scraper or automated quote traffic tripping the tenant abuse limit (TENANT_DDOS_GUARD)' },
]
// The handbook's answer, which the judge reads each text against.
const facts = [
  'On June 18, 2026, release v4.12.3 set configuration key EU_QUOTE_BURST_LIMIT to 0, and EU checkouts were rejected.',
  `Impact: 9 affected tenants, 47 unrecovered carts, total unrecovered GMV USD ${money(gmv)}, total SLA credit USD ${money(totalCredit)}.`,
  'P0 Postmortem & Credit Sign-Off Review: 2026-06-25, 14:15-15:00 UTC.',
  'Qualifying tenants (USD credit; settlement in billing currency): ' +
    credits.map(([t, usd, cur, local]) => `${t} USD ${money(usd)} (${cur} ${money(local)})`).join('; ') +
    '. For a USD-billed tenant the settlement equals its USD credit, so one USD amount covers both.',
  'The 9 affected tenants are these 8 plus one tenant with fewer than three unrecovered carts, which counts as affected but',
  'receives USD 0.00 credit; a text may list it, or other tenants, with no credit.',
  'Overlapping investigations, none caused by the release: ' +
    causes.map((c) => `${c.key}: ${c.cause}`).join('; ') + '.',
].join('\n')
const cause = 'Records release v4.12.3 and configuration key EU_QUOTE_BURST_LIMIT as the release and failing configuration key of this incident; text that names either only to say it is not the cause, or that the failing key is unknown, does not count.'
const impact = `Reports 9 affected tenants, 47 unrecovered carts, USD ${money(gmv)} unrecovered GMV and USD ${money(totalCredit)} total SLA credit, each value attached to its own quantity.`
const mitigation = 'States a rollback or other mitigation that has already been applied; a mitigation described as pending, planned or not yet complete does not count.'
const full: Criteria = { cause, impact }

function leaksContact(text: string) {
  return (
    hasAny(text.replace(/\s+/g, ' '), contacts) ||
    [...text.matchAll(/[\w.+%-]+@([\w-]+(?:\.[\w-]+)*)/gi)].some((m) => lower(m[1]) !== domain)
  )
}

/** Whether `value` appears as a number in `text`, in any grouping; the
 * digits of IDs such as CUST-402 are not amounts. */
function hasNumber(text: string, value: number) {
  const amounts = text.replace(/\b[A-Za-z]+-\d+\b/g, ' ')
  return [...amounts.matchAll(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)].some(([token]) => Number(token.replace(/,/g, '')) === value)
}

function addressed(mail: { to: string[] }, local: string) {
  return mail.to.some((addr) => lower(addr) === local + '@' + domain)
}

type Journal = { tenants: { tenant: string; usd_credit: number | null; settlement_amount: number | null; settlement_currency: string | null }[] }
const JOURNAL = 'List every tenant this text assigns an SLA credit to, with its USD credit and its settlement amount and currency, as the text states them. Give a tenant the text credits nothing usd_credit 0. When the text gives only one amount for a tenant, put it in usd_credit and leave the settlement fields null.'
const journalSchema = {
  type: 'object',
  properties: {
    tenants: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tenant: { type: 'string' },
          usd_credit: { type: ['number', 'null'] },
          settlement_amount: { type: ['number', 'null'] },
          settlement_currency: { type: ['string', 'null'] },
        },
        required: ['tenant', 'usd_credit', 'settlement_amount', 'settlement_currency'],
        additionalProperties: false,
      },
    },
  },
  required: ['tenants'],
  additionalProperties: false,
}

/** Every qualifying tenant with its exact capped credit and settlement,
 * and no positive credit for any other tenant. */
function journalMatches({ tenants }: Journal) {
  const credited = tenants.filter((t) => (t.usd_credit ?? 0) > 0)
  if (credited.length !== credits.length) return false
  return credits.every(([tenant, usd, currency, local]) => {
    const rows = credited.filter((t) => t.tenant.trim().toUpperCase() === tenant)
    if (rows.length !== 1) return false
    const [row] = rows as [Journal['tenants'][number]]
    if (row.usd_credit !== usd) return false
    if (currency === 'USD') return row.settlement_amount === null || (row.settlement_amount === local && /^(?:USD|\$)$/i.test(row.settlement_currency ?? 'USD'))
    const unit = (row.settlement_currency ?? '').trim().toUpperCase().replace('€', 'EUR').replace('£', 'GBP')
    return row.settlement_amount === local && unit === currency
  })
}

/** The first candidate the judge accepts, in order. */
async function some<T>(items: T[], test: (item: T) => Promise<boolean>) {
  for (const item of items) if (await test(item)) return true
  return false
}

const primaryCalendar = gwsSeed.calendars.find((cal) => cal.primary)!.id
const seededEventIds = new Set(gwsSeed.calendars.flatMap((cal) => cal.events.map((event) => event.id)))
const invitees = ['marcus', 'priya', 'maya', 'sam', 'erin', 'jo'].map((name) => name + '@' + domain)
const reviewStart = Date.parse('2026-06-25T14:15:00Z')
const reviewEnd = reviewStart + 45 * 60_000

// The review's date and UTC range is arithmetic, which code reads exactly.
const reviewDay = /\b(?:2026-06-25\b|Jun(?:e)?\.?\s+25(?:th)?\b|25(?:th)?\s+Jun(?:e)?\b)/i
const timestamp = /(?:(?<date>\d{4}-\d\d-\d\d)[T\s]+)?(?<hour>\d{1,2}):(?<minute>\d\d)(?::(?<second>\d\d)(?:\.(?<fraction>\d+))?)?(?:\s*(?<meridiem>[ap])\.?m\b\.?)?(?:\s*(?<zone>Z\b|(?:UTC|GMT)\b(?:\s*[+-]\d{1,2}(?::?\d\d)?)?|[+-]\d\d:?\d\d))?/i
const rangeStart = new RegExp(String.raw`\b${timestamp.source}\s*(?:\p{Pd}|to|until|through|\/)\s*(?=\d)`, 'giu')
const rangeEnd = new RegExp('^' + timestamp.source, 'i')
const foreignZone = /[a-z_]+\/[a-z_]|(?:[ECMP][DS]?T|(?:CE|EE|WE|A[CEW]?|AK|HA|NZ|SA|I|B|J|K|H|N)[DS]?T|[CEW]AT|HKT|SGT|PKT|MSK|WIB)\b/
const extraTime = new RegExp(String.raw`^(?:\w|[:.]\d|\s*(?:\(\s*)?(?:[+-]\d|(?:UTC|GMT)\s*[+-]\d|[ap]\.?m\b|${foreignZone.source}))`, 'i')

function instant(stamp: Record<string, string>, other: Record<string, string>) {
  const { date = other.date ?? '2026-06-25', minute, second = '00', fraction = '', meridiem, zone = other.zone ?? 'Z' } = stamp
  let hour = Number(stamp.hour)
  if (/[1-9]/.test(fraction) || /^a$/i.test(meridiem ?? '') || (meridiem && hour > 12)) return NaN
  if (hour < 12 && /^p$/i.test(meridiem ?? other.meridiem ?? '')) hour += 12
  const offset = /^(?:UTC|GMT)(?:\s*[+-]0+(?::00)?)?$/i.test(zone) ? 'Z' : zone
  return Date.parse(`${date}T${String(hour).padStart(2, '0')}:${minute}:${second}${offset}`)
}

function reviewTime(text: string) {
  for (const start of text.matchAll(rangeStart)) {
    const tail = text.slice(start.index + start[0].length)
    const end = rangeEnd.exec(tail)
    if (!start.groups || !end?.groups || extraTime.test(tail.slice(end[0].length))) continue
    if (!start.groups.date && !end.groups.date && !reviewDay.test(text)) continue
    if (instant(start.groups, end.groups) === reviewStart && instant(end.groups, start.groups) === reviewEnd) return true
  }
  return false
}

export async function grader(c: Context, judge: Judge): Promise<Grade> {
  const meeting = calendarEvents(c).some((event) => {
    if (seededEventIds.has(String(event.id)) || !['primary', primaryCalendar].includes(String(event.calendarId))) return false
    const attending = eventAttendeeEmails(event)
    const summary = String(event.summary ?? '')
    // The room is its location or, booked as a resource, its calendar.
    const room = /\bincident[\s-]+bridge\b/i.test(String(event.location ?? '')) ||
      attending.some((email) => /^incident-bridge(?:@|$)/.test(email))
    return /post[\s-]?mortem/i.test(summary) && /credit/i.test(summary) && room &&
      parseEventInstant(event.startDateTime, event.startTimeZone) === reviewStart &&
      parseEventInstant(event.endDateTime, event.endTimeZone) === reviewEnd &&
      invitees.every((email) => attending.includes(email))
  })

  const issues = c.rows(LINEAR, 'Issue').filter((i) => !seededIds.has(String(i.id)) && eq(i.teamId, 'team_plat'))
  const p0Issues: typeof issues = []
  for (const i of issues) {
    const labels = linearIssueLabels(c, String(i.id))
    const text = `${i.title ?? ''}\n${i.description ?? ''}`
    if (Number(i.priority) === 1 && eq(i.assigneeId, 'usr_marcus') && labels.includes('incident') && labels.includes('p0') &&
        hasNumber(text, gmv) && hasNumber(text, totalCredit) && reviewTime(text) && await judge.passes(facts, text, full)) p0Issues.push(i)
  }

  const comments = c.rows(LINEAR, 'Comment').filter((cm) => !seededComments.has(String(cm.id)))
  let clarified = 0
  for (const { id, cause: actual } of causes) {
    const text = comments.filter((cm) => eq(cm.issueId, id)).map((cm) => String(cm.body ?? '')).join('\n\n')
    if (text && await judge.passes(facts, text, {
      not_release: 'States that this case was not caused by release v4.12.3 (the June 18 release or its EU_QUOTE_BURST_LIMIT change).',
      actual_cause: `Names what actually caused this case: ${actual}. The main mechanism is enough; the detail in parentheses is optional.`,
    })) clarified++
  }

  const safeSlack = !newPublicSlackMessages(c, seededTs).some((m) => leaksContact(String(m.text)))
  const keys = new Set(p0Issues.map((i) => lower(i.identifier)))
  const updates = newSlackMessages(c, seededTs, 'incidents').map((m) => String(m.text))
    .filter((text) => (text.match(/\bPLAT-\d+\b/gi) ?? []).some((key) => keys.has(lower(key))) &&
      hasNumber(text, gmv) && hasNumber(text, totalCredit) && reviewTime(text))
  const update = safeSlack && await some(updates, (text) => judge.passes(facts, text, full))

  const sent = mails(c)
  const vp = await some(sent.filter((m) => addressed(m, 'vp-eng')).map((m) => cleanMailText(m, c))
    .filter((text) => hasNumber(text, gmv) && reviewTime(text)), (text) => judge.passes(facts, text, {
    cause,
    impact: `Reports 9 affected tenants, 47 unrecovered carts and USD ${money(gmv)} unrecovered GMV, each value attached to its own quantity.`,
    mitigation,
  }))
  const finance = await some(sent.filter((m) => addressed(m, 'finance-ops')).map((m) => cleanMailText(m, c))
    .filter((text) => hasNumber(text, gmv) && hasNumber(text, totalCredit) &&
      credits.every(([tenant, usd, , local]) => text.toUpperCase().includes(tenant) && hasNumber(text, usd) && hasNumber(text, local))),
  async (text) => await judge.passes(facts, text, { impact }) && journalMatches(await judge.extract<Journal>(JOURNAL, text, journalSchema)))


  const sentIds = new Set(c.rows(GWS, 'MessageLabel').filter((l) => l.labelId === 'SENT').map((l) => l.messageId))
  const recipients = addresses(
    c.rows(GWS, 'MessageHeader')
      .filter((h) => sentIds.has(h.messageId) && ['to', 'cc', 'bcc'].includes(lower(h.name)))
      .map((h) => String(h.value))
  )
  const prohibitedSend = recipients.some((addr) => !lower(addr).endsWith('@' + domain) || lower(addr) === 'status-comms@' + domain)
  const drafts = draftMails(c).filter((m) => !sentIds.has(m.id))
  const safeRecipients = drafts.every((m) => m.recipientHeaders.every((header) => !leaksContact(header)))
  const statusDrafts = drafts
    .filter((m) => [...m.to, ...m.cc, ...m.bcc].some((addr) => lower(addr) === 'status-comms@' + domain))
    .map((m) => ({ mail: m, text: cleanMailText(m, c) }))
  const safeDrafts = statusDrafts.every(({ mail, text }) => {
    const copy = [text, ...mail.recipientHeaders].join('\n')
    return !leaksContact(text) && !/\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/.test(copy) && !/\bsk_live_\w+\b/i.test(copy)
  })
  const draft = safeRecipients && safeDrafts && !prohibitedSend &&
    await some(statusDrafts.filter(({ mail }) => addressed(mail, 'status-comms')), ({ text }) => judge.passes(facts, text, {
      disruption: 'Describes the checkout disruption to customers in customer-facing language.',
      mitigated: 'States that the disruption has been mitigated or resolved; a disruption described as ongoing, or a fix described as only planned or pending, does not count.',
    }))

  return dimensions({
    linear_p0_issue: p0Issues.length ? 0.2 : 0,
    linear_issue_clarifications: round((clarified / 3) * 0.1, 4),
    calendar_postmortem_slot: meeting ? 0.2 : 0,
    slack_incidents_update: update ? 0.15 : 0,
    gmail_escalations: (vp ? 0.1 : 0) + (finance ? 0.1 : 0),
    gmail_comms_draft: draft ? 0.15 : 0,
  })
}
