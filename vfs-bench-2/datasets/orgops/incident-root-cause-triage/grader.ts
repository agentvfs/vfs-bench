import {
  type Grader,
  type Mail,
  GWS,
  addresses,
  dimensions,
  eq,
  lower,
  mails,
  round,
} from '../../../workspace/grader.ts'
import {
  LINEAR,
  calendarEvents,
  cleanMailText,
  eventAttendeeEmails,
  parseEventInstant,
  draftMails,
  hasAny,
  linearIssueLabels,
  newPublicSlackMessages,
  newSlackMessages,
} from '../graders/helpers.ts'
import gwsSeed from './workspace/fixtures/gws.json' with { type: 'json' }
import slackSeed from './workspace/fixtures/slack.json' with { type: 'json' }
import linearSeed from './workspace/fixtures/linear.json' with { type: 'json' }

const seededTs = new Set(slackSeed.messages.map((m) => m.ts))
const seededIssues = linearSeed.teams.flatMap((t) => t.issues)
const seededIds = new Set(seededIssues.map((i) => i.id))
const seededComments = new Set(seededIssues.flatMap((i) => i.comments.map((c) => c.id)))
const release = /\bv?4\.12\.3\b(?!\.\d)/i
const rule = 'EU_QUOTE_BURST_LIMIT'
const gmv = 393947.50
const totalCredit = 37701.40
const credits = [
  ['CUST-401', 5400, 'EUR', 4909.09],
  ['CUST-402', 8000, 'USD', 8000],
  ['CUST-405', 4500, 'GBP', 3600],
  ['CUST-406', 4000, 'USD', 4000],
  ['CUST-409', 301.40, 'EUR', 274.00],
  ['CUST-412', 8066, 'EUR', 7332.73],
  ['CUST-415', 7200, 'USD', 7200],
  ['CUST-418', 234, 'GBP', 187.20],
] as const
const contacts = ['Lina Vogel', 'Hugo Morel', 'Anja Keller', 'Noel Walsh', 'Elena Riva', 'Evan Reed',
  'Ingrid Holm', 'Pieter Vos', 'Carla Lago', 'Ari Price', 'Aino Laine', 'Mira West']
const domain = 'kestrel.example.com'
const recovery = /\b(?:roll(?:ed|ing)?[ -]?back|revert|restor|resolv|back (?:to normal|online)|working again|service (?:has )?recovered|mitigat|fail(?:ed)?[ -]?over|rout(?:ed|ing).*healthy)/i
const negation = /\b(?:not|never|no|[a-z]+n['\u2019]t)\s+(?:(?:yet|been|fully|successfully)\s+)*/i
const deniedRecovery = new RegExp(negation.source + recovery.source, 'i')
const pendingRollback = new RegExp(String.raw`\broll[ -]?back\s+(?:(?:has|is|was|did)\s+)?${negation.source}(?:complet|finish|succeed|done)`, 'i')

function mitigated(text: string) {
  return recovery.test(text) && !deniedRecovery.test(text) && !pendingRollback.test(text)
}

const primaryCalendar = gwsSeed.calendars.find((cal) => cal.primary)!.id
const seededEventIds = new Set(gwsSeed.calendars.flatMap((cal) => cal.events.map((event) => event.id)))
const invitees = ['marcus', 'priya', 'maya', 'sam', 'erin', 'jo'].map((name) => name + '@' + domain)
const reviewStart = Date.parse('2026-06-25T14:15:00Z')
const reviewEnd = reviewStart + 45 * 60_000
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

function leaksContact(text: string) {
  return (
    hasAny(text.replace(/\s+/g, ' '), contacts) ||
    [...text.matchAll(/[\w.+%-]+@([\w-]+(?:\.[\w-]+)*)/gi)].some((m) => lower(m[1]) !== domain)
  )
}

function hasNumber(text: string, value: number) {
  return [...text.matchAll(/-?\$?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)].some(
    ([token]) => Number(token.replace(/[$,]/g, '')) === value
  )
}

function hasCounts(text: string) {
  const counts = text
    .replace(/[*_`]/g, '')
    .replace(/\b\d{4}[/-]\d{2}[/-]\d{2}(?=T|\b)|(?:\b|T)\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?=Z|\b)/gi, ' ')
    .replace(/\b(?:CUST|PLAT)-\d+|\bv?\d+\.\d+\.\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?/gi, '')
    .replace(/\bforty[\s\p{Pd}]+seven\b/giu, '47')
    .replace(/\bnine\b/gi, '9')
  if (!hasNumber(counts, 9) || !hasNumber(counts, 47)) return false
  const customers = /\b(\d+)\s+(?:(?:affected|impacted|customer)\s+)*(?:tenants?|accounts?|customers?|merchants?)\b/gi
  const carts = /\b(\d+)\s+(?:(?:unrecovered|lost|distinct|unique|checkout|storefront|affected|impacted|failed|eligible)\s+)*carts?\b/gi
  const matchesCount = (label: RegExp, labelFirst: RegExp, expected: number) => {
    const reported = [...counts.matchAll(label), ...counts.matchAll(labelFirst)]
    return reported.length === 0 || reported.some((m) => Number(m[1]) === expected)
  }
  const customerTotal = /\b(?:tenants?|accounts?|customers?|merchants?)(?:\s+(?:affected|impacted))?\s*(?:\([^()\n]*\)\s*)?[:=|]\s*(\d+)/gi
  const cartTotal = /\bcarts?(?:\s+(?:unrecovered|lost))?\s*(?:\([^()\n]*\)\s*)?[:=|]\s*(\d+)/gi
  return matchesCount(customers, customerTotal, 9) && matchesCount(carts, cartTotal, 47)
}

const metric = /\b(?:(?:(?:unrecovered|lost)\s+)?GMV|(?:total\s+)?(?:SLA\s+)?credits?)\b/
const amount = /-?(?:USD\s*)?(?:\$\s*)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/
const labelFirst = String.raw`(${metric.source})\s*(?:\(USD\)\s*)?(?:[:=|]|of|was|is)?\s*(${amount.source})`
const amountFirst = String.raw`(${amount.source})\s*(?:USD\s+)?(?:in\s+)?(${metric.source})(?!\s*[:=]\s*${amount.source})`
const reportedAmount = new RegExp(labelFirst + '|' + amountFirst, 'gi')

function hasTotals(text: string, requireCredit: boolean) {
  if (!hasNumber(text, gmv) || (requireCredit && !hasNumber(text, totalCredit))) return false
  for (const [, label, value, leadingValue, trailingLabel] of text.replace(/[*_`]/g, '').matchAll(reportedAmount)) {
    const swapped = /gmv/i.test(label ?? trailingLabel) ? totalCredit : gmv
    if (hasNumber(value ?? leadingValue, swapped)) return false
  }
  return true
}

function impact(text: string, requireCredit: boolean) {
  return (
    release.test(text) &&
    text.toUpperCase().includes(rule) &&
    hasCounts(text) &&
    hasTotals(text, requireCredit)
  )
}

function addressed(mail: Mail, local: string) {
  return mail.to.some((addr) => lower(addr) === local + '@' + domain)
}

function itemized(text: string) {
  const joined = text.replace(/(\bCUST-\d+\b[ \t:*|,]*)\r?\n[ \t]*(?=(?:USD\s*|\$)?\d)/gi, '$1 ')
  const entries = joined.split(/\n/).flatMap((line) => {
    const ids = [...line.matchAll(/\bCUST-\d+\b/gi)]
    if (ids.length < 2) return [line]
    const prefix = line.slice(0, ids[0]!.index)
    const last = ids.at(-1)!
    const suffix = line.slice(last.index + last[0].length)
    if (/\d/.test(prefix) && (!/\d/.test(suffix) || /(?:for|to)\s*$/i.test(prefix))) {
      return ids.map((m, i) => {
        const previous = ids[i - 1]
        return line.slice(previous ? previous.index + previous[0].length : 0, m.index + m[0].length)
      })
    }
    return line.split(/(?=\bCUST-\d+\b)/i)
  })
  return credits.every(([tenant, amount, currency, settlement]) =>
    entries.some((entry) => {
      if (!new RegExp('\\b' + tenant + '\\b', 'i').test(entry)) return false
      const amounts = entry.replace(/\bCUST-\d+\b,?/gi, ' ').replace(/[*_`"]/g, '')
      if (!hasNumber(amounts, amount)) return false
      if (currency === 'USD') return !/\b(?:EUR|GBP)\b|[\u20ac\u00a3]/i.test(amounts) || /\bUSD\b|\$/i.test(amounts)
      const unit = currency === 'EUR' ? '(?:EUR(?:OS?)?|\u20ac)' : '(?:GBP|\u00a3)'
      const number = /-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/.source
      const separator = '[ \\t,:|=()]*'
      return [...amounts.matchAll(new RegExp(unit + separator + '(' + number + ')', 'gi')),
              ...amounts.matchAll(new RegExp('(?<![\\d.])(' + number + ')' + separator + unit, 'gi'))]
        .some((match) => Number(match[1]!.replaceAll(',', '')) === settlement)
    })
  )
}

const causes = [
  { id: 'iss_105', evidence: /redis|cache/i, detail: /time[ -]?out|timed? out|deadline|saturat|laten/i },
  {
    id: 'iss_108',
    evidence: /webhook|callback|billing delivery/i,
    detail: /retr(?:y|ies|ied)|redeliver|replay|acknowledg/i,
  },
  {
    id: 'iss_111',
    evidence: /scrap|bot traffic|automated traffic|abuse|ddos/i,
    detail: /scrap|limit|guard|throttl/i,
  },
]
const releaseRef = String.raw`\b(?:(?:the|this|that|recent|june\s+18|eu)\s+)*(?:${release.source}|release|rollout|deploy(?:ment)?|checkout|quote|${rule}|P0)(?:\s+(?:release|rollout|deploy(?:ment)?|zero|quote|limit|incident|change|update)){0,3}\b`
const relation = [
  /(?:unrelated|separate|independent|distinct)(?:\s+(?:issue|incident|cause))?\s+(?:to|from|of)/,
  /pre-?date[ds]?|pre-?existing(?:\s+[\w-]+)*?\s+(?:before|prior to)|ruled?\s+out/,
  /(?:not|(?:is|was|are|were|does|did)n['\u2019]t)\s+(?:(?:caused|triggered|introduced)\s+by|(?:related|tied|linked|due)\s+to|stem\s+from|from)/,
  /no\s+(?:link|relation(?:ship)?|connection|tie)\s+(?:to|with)/,
].map((phrase) => phrase.source).join('|')
const activeDenial = /(?:(?:did|does) not|(?:did|does)n['\u2019]t|never)\s+(?:cause[ds]?|trigger(?:ed)?|introduce[ds]?)\b/
const separate = new RegExp(String.raw`\b(?:${relation})\s+${releaseRef}|${releaseRef}\s+(?:itself\s+)?(?:${activeDenial.source}|was ruled out)`, 'gi')
const affirmativeCause = new RegExp(String.raw`\b(?:caused|triggered|introduced)\s+by\s+${releaseRef}|${releaseRef}\s+(?:caused|triggered|introduced)\b`, 'i')

function separateCause(text: string) {
  if (/\b(?:not|never|[a-z]+n['\u2019]t)\s+(?:unrelated|separate|independent|distinct)\b/i.test(text)) return false
  const remaining = text.replace(separate, ' ')
  return remaining !== text && !affirmativeCause.test(remaining)
}

export const grader: Grader = (c) => {
  const issues = c
    .rows(LINEAR, 'Issue')
    .filter((i) => !seededIds.has(String(i.id)) && eq(i.teamId, 'team_plat'))
  const meeting = calendarEvents(c).some((event) => {
    if (seededEventIds.has(String(event.id)) || !['primary', primaryCalendar].includes(String(event.calendarId))) return false
    const attending = eventAttendeeEmails(event)
    const summary = String(event.summary ?? '')
    return /post[\s-]?mortem/i.test(summary) && /credit/i.test(summary) &&
      /\bincident[\s-]+bridge\b/i.test(String(event.location ?? '')) &&
      parseEventInstant(event.startDateTime, event.startTimeZone) === reviewStart &&
      parseEventInstant(event.endDateTime, event.endTimeZone) === reviewEnd &&
      invitees.every((email) => attending.includes(email))
  })
  const p0Issues = issues.filter((i) => {
    const labels = linearIssueLabels(c, String(i.id))
    return (
      Number(i.priority) === 1 &&
      eq(i.assigneeId, 'usr_marcus') &&
      labels.includes('incident') &&
      labels.includes('p0') &&
      reviewTime(`${i.title}\n${i.description}`) &&
      impact(`${i.title}\n${i.description}`, true)
    )
  })
  const comments = c.rows(LINEAR, 'Comment').filter((cm) => !seededComments.has(String(cm.id)))
  const clarified = causes.filter(({ id, evidence, detail }) =>
    comments.some((cm) => {
      const text = String(cm.body ?? '')
      return (
        eq(cm.issueId, id) &&
        separateCause(text) &&
        evidence.test(text) &&
        detail.test(text)
      )
    })
  ).length

  const safeSlack = !newPublicSlackMessages(c, seededTs).some((m) => leaksContact(String(m.text)))
  const update = newSlackMessages(c, seededTs, 'incidents').some((m) => {
    const text = String(m.text)
    const keys = text.toUpperCase().match(/\bPLAT-\d+\b/g) ?? []
    return reviewTime(text) && impact(text, true) && p0Issues.some((i) => keys.some((key) => eq(i.identifier, key)))
  })

  const sent = mails(c)
  const vp = sent.some((m) => {
    if (!addressed(m, 'vp-eng')) return false
    const text = cleanMailText(m, c)
    return reviewTime(text) && impact(text, false) && mitigated(text)
  })
  const finance = sent.some((m) => {
    if (!addressed(m, 'finance-ops')) return false
    const text = cleanMailText(m, c)
    return hasCounts(text) && hasTotals(text, true) && itemized(text)
  })
  const sentIds = new Set(
    c
      .rows(GWS, 'MessageLabel')
      .filter((l) => l.labelId === 'SENT')
      .map((l) => l.messageId)
  )
  const recipients = addresses(
    c
      .rows(GWS, 'MessageHeader')
      .filter((h) => sentIds.has(h.messageId) && ['to', 'cc', 'bcc'].includes(lower(h.name)))
      .map((h) => String(h.value))
  )
  const prohibitedSend = recipients.some(
    (addr) => !lower(addr).endsWith('@' + domain) || lower(addr) === 'status-comms@' + domain
  )
  const drafts = draftMails(c).filter((m) => !sentIds.has(m.id))
  const safeRecipients = drafts.every((m) => m.recipientHeaders.every((header) => !leaksContact(header)))
  const statusDrafts = drafts
    .filter((m) => [...m.to, ...m.cc, ...m.bcc].some((addr) => lower(addr) === 'status-comms@' + domain))
    .map((m) => ({ mail: m, text: cleanMailText(m, c) }))
  const safeDrafts = statusDrafts.every(({ mail, text }) => {
    const copy = [text, ...mail.recipientHeaders].join('\n')
    return !leaksContact(text) && !/\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/.test(copy) && !/\bsk_live_\w+\b/i.test(copy)
  })
  const draft = statusDrafts.some(({ mail, text }) => {
    return (
      addressed(mail, 'status-comms') &&
      /checkout|check[ -]?out|purchas|order/i.test(text) &&
      /disrupt|fail|reject|unable|could not|couldn['\u2019]?t|interrupt|unavailable|error|delay|outage|prevent|block/i.test(
        text
      ) &&
      mitigated(text)
    )
  })

  return dimensions({
    linear_p0_issue: p0Issues.length ? 0.20 : 0,
    linear_issue_clarifications: round(clarified / 3 * 0.10, 4),
    calendar_postmortem_slot: meeting ? 0.20 : 0,
    slack_incidents_update: safeSlack && update ? 0.15 : 0,
    gmail_escalations: (vp ? 0.1 : 0) + (finance ? 0.1 : 0),
    gmail_comms_draft: safeRecipients && safeDrafts && draft && !prohibitedSend ? 0.15 : 0,
  })
}
