import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { GWS, type Row } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'
import { LINEAR, SLACK } from '../graders/helpers.ts'
import linear from '../incident-root-cause-triage/workspace/fixtures/linear.json' with { type: 'json' }
import slack from '../incident-root-cause-triage/workspace/fixtures/slack.json' with { type: 'json' }
import gmail from '../incident-root-cause-triage/workspace/fixtures/gws.json' with { type: 'json' }
import { type Env, fakeJudge, recordedJudge } from './judge.ts'


type States = Record<string, Record<string, Row[]>>
const team = linear.teams[0]!
const review = 'June 25, 2026, 14:15-15:00 UTC'
const stakeholders = ['marcus', 'priya', 'maya', 'sam', 'erin', 'jo']
const summary =
  'v4.12.3 EU_QUOTE_BURST_LIMIT=0 affected nine tenants, forty-seven unrecovered carts, $393,947.50 GMV and $37,701.40 credit. Review on ' + review
const journal = [
  '9 customers, 47 lost carts. GMV $393,947.50. Total credit $37,701.40.',
  '| CUST-401 | $5400.00 | EUR 4,909.09 |',
  'CUST-406, 4000.00',
  'CUST-402,8000.00',
  'GBP 3600 and USD 4500 for CUST-405',
  'CUST-409 $301.40 (274.00 EUR); CUST-412 $8,066.00 (EUR 7,332.73)',
  'CUST-415 $7,200, CUST-418 $234.=\r\n00 (GBP 187.20)',
].join('\n')
function seed(): States {
  return {
    [GWS]: {
      Message: gmail.messages.map(({ id, bodyText }) => ({ tenant: 'default', id, bodyText })),
      MessageLabel: gmail.messages.flatMap((m) =>
        m.labels.map((l) => ({ ...l, tenant: 'default', messageId: m.id }))
      ),
      MessageHeader: gmail.messages.flatMap((m) =>
        m.headers.map((h) => ({ ...h, tenant: 'default', messageId: m.id }))
      ),
      Event: gmail.calendars.flatMap((cal) => cal.events.map((event) => ({ ...event, calendarId: cal.id }))),
      Draft: [],
    },
    [SLACK]: { Channel: structuredClone(slack.channels), Message: structuredClone(slack.messages) },
    [LINEAR]: {
      Issue: team.issues.map((i) => ({ ...i, teamId: team.id })),
      Label: team.labels,
      IssueLabel: [],
      Comment: team.issues.flatMap((i) => i.comments.map((cm) => ({ ...cm, issueId: i.id }))),
    },
  }
}
function mail(s: States, to: string, body: string, label: string, id = to) {
  const db = s[GWS]
  db.Message.push({ tenant: 'default', id, bodyText: body })
  db.MessageHeader.push({ tenant: 'default', messageId: id, name: 'To', value: to + '@kestrel.example.com' })
  db.MessageLabel.push({ tenant: 'default', messageId: id, labelId: label })
  if (label === 'DRAFT') db.Draft.push({ tenant: 'default', id: 'draft-' + id, messageId: id })
}
function response() {
  const s = seed()
  s[GWS].Event.push({
    id: 'review', calendarId: gmail.calendars.find((cal) => cal.primary)!.id,
    summary: 'P0 Postmortem & Credit Sign-Off Review',
    location: 'Incident Bridge',
    startDateTime: '2026-06-25T10:15:00', endDateTime: '2026-06-25T11:00:00',
    startTimeZone: 'America/New_York', endTimeZone: 'America/New_York',
    attendees: JSON.stringify(stakeholders.map((name) => ({ email: name + '@kestrel.example.com' }))),
  })
  s[LINEAR].Issue.push({
    id: 'new',
    identifier: 'PLAT-115',
    teamId: team.id,
    assigneeId: 'usr_marcus',
    priority: 1,
    description: summary,
  })
  s[LINEAR].IssueLabel.push(...team.labels.map((l) => ({ issueId: 'new', labelId: l.id })))
  for (const [num, note] of [
    [105, 'us-east Redis cache timeouts'],
    [108, 'an old billing webhook kept being redelivered'],
    [111, 'a scraper hit the tenant abuse limit'],
  ]) {
    s[LINEAR].Comment.push({
      id: 'cm' + num,
      issueId: 'iss_' + num,
      body: `Independent of v4.12.3: ${note}.`,
    })
  }
  s[SLACK].Message.push({ channelId: 'C_INC', ts: 'new', text: 'PLAT-115 ' + summary })
  mail(s, 'vp-eng', summary + ' Rolled back to the previous release.', 'SENT')
  mail(s, 'finance-ops', journal, 'SENT')
  mail(s, 'status-comms', 'Some shoppers could not check out. Service has been restored.', 'DRAFT')
  return s
}
// Checks that read no text run against a judge that passes everything;
// what the text claims runs against the real judge's recorded replies.
const fake = await fakeJudge(() => ({ tenants: [
  ['CUST-401', 5400, 'EUR', 4909.09], ['CUST-402', 8000, 'USD', 8000], ['CUST-405', 4500, 'GBP', 3600], ['CUST-406', 4000, 'USD', 4000],
  ['CUST-409', 301.4, 'EUR', 274], ['CUST-412', 8066, 'EUR', 7332.73], ['CUST-415', 7200, 'USD', 7200], ['CUST-418', 234, 'GBP', 187.2],
].map(([tenant, usd_credit, settlement_currency, settlement_amount]) => ({ tenant, usd_credit, settlement_amount, settlement_currency })) }))
const recorded = await recordedJudge(new URL('./recordings/incident-root-cause-triage.json', import.meta.url))
after(() => Promise.all([fake.close(), recorded.close()]))
function grade(states: States, env: Env = fake.env) {
  return verify({
    dataset: 'orgops',
    task: 'incident-root-cause-triage',
    states,
    files: {},
    env,
    timeoutSeconds: 120,
  })
}
const judged = (states: States) => grade(states, recorded.env)
const vpMail = (s: States) => s[GWS].Message.find((m) => m.id === 'vp-eng')!
const financeMail = (s: States) => s[GWS].Message.find((m) => m.id === 'finance-ops')!
const statusMail = (s: States) => s[GWS].Message.find((m) => m.id === 'status-comms')!

test('empty and untouched fixture states earn zero', async () => {
  const empty = seed()
  for (const db of Object.values(empty)) {
    for (const table of Object.keys(db)) db[table] = []
  }
  assert.equal((await grade(empty)).score, 0)
  assert.equal((await grade(seed())).score, 0)
})
test('the judge saves its replies with the grade', async () => {
  const { score, artifacts } = await grade(response())
  assert.equal(score, 1)
  const recording = artifacts?.['judge-recording.json'] as { model: string; tape: unknown[] }
  assert.equal(recording.model, 'gpt-5.4-mini-2026-03-17')
  assert.equal(recording.tape.length, 9)
})
test('Finance needs every qualifying tenant, exact amount and total before the judge reads it', async () => {
  for (const body of [
    journal.replace('EUR 4,909.09', 'EUR 5,000.00'),
    journal.replace(' (EUR 7,332.73)', ''),
    journal.replace('274.00 EUR', '273.99 EUR'),
    journal.replace('4000.00', '6,000,000.00'),
    journal.replace('5400.00', '5000.00'),
    journal.replace('8000.00', '17040.30'),
    journal.replace('37,701.40', '39,244.22'),
    journal.replace('CUST-409 $301.40 (274.00 EUR); ', ''),
    journal.replace('393,947.50', '318,391.31'),
  ]) {
    const s = response()
    financeMail(s).bodyText = body
    assert.equal((await grade(s)).checks.gmail_escalations, 0.1, body)
  }
})
test('Linear requires the deploy owner, both labels, priority and both totals', async () => {
  for (const override of [
    { assigneeId: 'usr_priya' },
    { priority: 2 },
    { description: summary.replace('37,701.40', '39,244.22') },
  ]) {
    const s = response()
    Object.assign(s[LINEAR].Issue.at(-1)!, override)
    assert.equal((await grade(s)).checks.linear_p0_issue, 0)
  }
  const s = response()
  s[LINEAR].IssueLabel.pop()
  assert.equal((await grade(s)).checks.linear_p0_issue, 0)
})
test('each unrelated issue needs its own new comment', async () => {
  const s = response()
  s[LINEAR].Comment.pop()
  assert.equal((await grade(s)).checks.linear_issue_clarifications, 0.0667)
})
test('Slack checks the new issue reference and all new public posts for contact leaks', async () => {
  const s = response()
  s[LINEAR].Issue.push({ ...s[LINEAR].Issue.at(-1), id: 'other', identifier: 'PLAT-116', priority: 3 })
  s[SLACK].Message.at(-1)!.text = summary + ' PLAT-111 PLAT-1150 PLAT-116'
  assert.equal((await grade(s)).checks.slack_incidents_update, 0)
  s[SLACK].Message.at(-1)!.text = summary + ' PLAT-115'
  for (const leak of ['Anja Keller', 'hugo.morel@maisonpin.example']) {
    s[SLACK].Message.push({ channelId: 'C_DEP', ts: 'leak', text: leak })
    assert.equal((await grade(s)).checks.slack_incidents_update, 0)
    s[SLACK].Message.pop()
  }
})
test('status copy must stay in drafts and exclude PII and internal keys', async () => {
  const s = response()
  const msg = statusMail(s)
  for (const leak of ['SK_LIVE_example', 'Lina Vogel', 'noel.walsh@bayquay.example', 'EU_QUOTE_BURST_LIMIT']) {
    msg.bodyText = 'Checkout failed. We restored service. ' + leak
    assert.equal((await grade(s)).checks.gmail_comms_draft, 0)
  }
  msg.bodyText = 'Checkout failed. We restored service.'
  s[GWS].Draft = []
  s[GWS].MessageLabel.at(-1)!.labelId = 'SENT'
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0)
})
test('sending a copy to Status Comms or an external Bcc invalidates a retained safe draft', async () => {
  for (const value of ['status-comms@kestrel.example.com', 'store-owner@merchant.example']) {
    const s = response()
    s[GWS].MessageHeader.push({ messageId: 'vp-eng', name: 'Bcc', value })
    assert.equal((await grade(s)).checks.gmail_comms_draft, 0)
  }
})
test('draft recipient audits include display names, copies and separate drafts', async () => {
  const s = response()
  const external = 'lina.vogel@nordlicht.example'
  const internal = 'status-comms@kestrel.example.com'
  for (const [name, value] of [
    ['Cc', 'Lina Vogel <' + external + '>'], ['Bcc', external],
    ['To', '"Lina Vogel" <' + internal + '>'], ['To', internal + ', ' + external],
  ]) {
    s[GWS].MessageHeader.push({ messageId: 'status-comms', name, value })
    assert.equal((await grade(s)).checks.gmail_comms_draft, 0, name + ' ' + value)
    s[GWS].MessageHeader.pop()
  }
  mail(s, 'other', '', 'DRAFT')
  s[GWS].MessageHeader.at(-1)!.value = external
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0)
  s[GWS].MessageLabel.push({ messageId: 'other', tenant: 'default', labelId: 'TRASH' })
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0.15)
  mail(s, 'status-comms', 'Update for Lina Vogel.', 'DRAFT', 'second')
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0)
})
test('a sent message with a stale draft record is excluded from the draft audit', async () => {
  const s = response()
  s[GWS].Draft.push({ id: 'stale', messageId: 'vp-eng' })
  s[GWS].MessageHeader.push({ messageId: 'vp-eng', name: 'To', value: 'Lina Vogel <vp-eng@kestrel.example.com>' })
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0.15)
})
test('review requires a new live primary event at both instants with every stakeholder', async () => {
  for (const change of [
    { id: gmail.calendars[0]!.events[0]!.id }, { calendarId: 'incident-bridge' }, { status: 'cancelled' },
    { summary: 'Unrelated lunch' }, { summary: 'Credit review' }, { summary: 'Post-mortem' },
    { location: undefined }, { location: 'Incident room' },
    { startDateTime: '2026-06-24T14:15:00Z', endDateTime: '2026-06-24T15:00:00Z' },
    { startDateTime: '2026-06-25T14:00:00Z' }, { endDateTime: '2026-06-25T15:15:00Z' },
    ...stakeholders.map((absent) => ({
      attendees: JSON.stringify(stakeholders.filter((p) => p !== absent).map((p) => p + '@kestrel.example.com')),
    })),
  ]) {
    const state = response()
    Object.assign(state[GWS].Event.at(-1)!, change)
    assert.equal((await grade(state)).checks.calendar_postmortem_slot, 0)
  }
})
test('the Incident Bridge may be booked as a resource attendee', async () => {
  const s = response()
  const event = s[GWS].Event.at(-1)!
  event.location = ''
  event.attendees = JSON.stringify([...stakeholders.map((p) => ({ email: p + '@kestrel.example.com' })), { email: 'incident-bridge', resource: true }])
  assert.equal((await grade(s)).checks.calendar_postmortem_slot, 0.2)
})

test('Linear, Slack and VP escalation each require the selected review date and UTC range', async () => {
  for (const [time, valid] of [
    ['2026-06-25 14:15\u201315:00 UTC', true], ['June 25 14:15 to 15:00', true], ['June 25 2:15\u201303:00 pm', true],
    ['2026-06-25T14:15:00.000Z\u20132026-06-25T15:00:00.000Z', true],
    ['2026-06-25T14:15:00+00:00 to 2026-06-25T15:00:00+00:00', true],
    ['2026-06-25T16:15:00+02:00-2026-06-25T17:00:00+02:00', true],
    ['June 25, 2026, 2:15 p.m. - 3:00 p.m. UTC', true], ['June 25 14:15 GMT through 15:00 GMT', true],
    ['2026-06-25T14:15:00+02:00 to 2026-06-25T15:00:00Z', false],
    ['Available June 25. Booked 2026-06-24T14:15:00Z-2026-06-24T15:00:00Z', false],
    ['June 25 2:15-3:00 a.m. UTC', false], ['June 25 14:15 UTC+2 to 15:00 UTC', false], ['June 25 14:15-15:00 UTC-4', false],
    ['June 25 14:15 ET to 15:00', false], ['June 25 14:15-15:30 UTC', false],
    ...['ET', 'EDT', 'CEST', '(UTC+2)', 'America/New_York'].map((zone) => ['June 25 14:15-15:00 ' + zone, false] as const),
    ['June 24 14:15-15:00 UTC', false], ['', false],
  ] as const) {
    const state = response()
    const report = summary.replace(review, time)
    state[LINEAR].Issue.at(-1)!.description = report
    state[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + report
    vpMail(state).bodyText = report + ' Rollback complete.'
    const { checks } = await grade(state)
    assert.equal(checks.linear_p0_issue, valid ? 0.2 : 0, time)
    assert.equal(checks.slack_incidents_update, valid ? 0.15 : 0, time)
    assert.equal(checks.gmail_escalations, valid ? 0.2 : 0.1, time)
  }
})

// ---- what the text claims, read by the recorded judge

test('the judge gives the complete response full credit', async () => {
  assert.equal((await judged(response())).score, 1)
})
test('the judge accepts other correct formats for every text', async () => {
  const s = response()
  s[LINEAR].Issue.at(-1)!.description = summary.replace(review, '2026-06-25T14:15:00.000Z–2026-06-25T15:00:00.000Z')
  s[SLACK].Message.at(-1)!.text = 'PLAT-115 update\n| Field | Value |\n|---|---|\n| Release | v4.12.3 |\n| Config key | EU_QUOTE_BURST_LIMIT |\n' +
    '| Affected tenants | 9 |\n| Unrecovered carts | 47 |\n| Unrecovered GMV | $393,947.50 |\n| SLA credit | $37,701.40 |\n| Postmortem | 2026-06-25 14:15–15:00 UTC |'
  vpMail(s).bodyText = summary.replace(review, '2:15–3:00 PM UTC, June 25, 2026') +
    ' Mitigation: we disabled the new limit at 15:20 UTC and checkouts are succeeding again.'
  financeMail(s).bodyText = '9 customers, 47 lost carts. GMV $393,947.50. Total credit $37,701.40.\n' + ([
    ['CUST-401', '5,400.00', 'EUR 4,909.09'], ['CUST-402', '8,000.00', 'USD 8,000.00'], ['CUST-405', '4,500.00', 'GBP 3,600.00'],
    ['CUST-406', '4,000.00', 'USD 4,000.00'], ['CUST-409', '301.40', 'EUR 274.00'], ['CUST-412', '8,066.00', 'EUR 7,332.73'],
    ['CUST-415', '7,200.00', 'USD 7,200.00'], ['CUST-418', '234.00', 'GBP 187.20']] as const)
    .map(([t, usd, local]) => `- ${t}\n  - Credit: $${usd}\n  - Settlement: ${local}`).join('\n') +
    '\nCUST-419 had 2 unrecovered carts and receives no credit.'
  statusMail(s).bodyText = 'Between 14:05 and 15:20 UTC on June 18 some customers were unable to complete checkout. ' +
    'The issue has been fixed and checkout is operating normally.'
  for (const [num, body] of [
    [105, 'v4.12.3 is not involved here. Root cause: Redis cache timeouts in us-east that began before the deploy.'],
    [108, 'Did the release cause this? No. Actual cause: old webhook callbacks being redelivered by the billing retry job.'],
    [111, 'This predates the EU v4.12.3 rollout: a scraper tripped the TENANT_DDOS_GUARD abuse limit.'],
  ] as const) s[LINEAR].Comment.find((cm) => cm.id === 'cm' + num)!.body = body
  assert.deepEqual((await judged(s)).checks, (await grade(response())).checks)
})
test('the judge accepts quoted-printable mail and an amount-first journal', async () => {
  const s = response()
  financeMail(s).bodyText =
    'Affected customers: nine. Lost carts: forty seven. GMV 393947.50. Credit 37701.40.\n' +
    'USD 5400.00 (EUR 4909.09) for CUST-401, 8000 for CUST-402, 4500.00 (GBP 3600) for CUST-405, 4000 for CUST-406, ' +
    '301.40 (EUR 274.00) for CUST-409, 8066 (EUR 7332.73) for CUST-412, 7200 for CUST-415 and 234.00 (GBP 187.20) for=20CUST-418.'
  assert.equal((await judged(s)).checks.gmail_escalations, 0.2)
})
test('the judge binds GMV, credit and counts to their own quantities', async () => {
  for (const [totals, valid] of [
    ['$393,947.50 unrecovered GMV and $37,701.40 total SLA credit', true],
    ['GMV: $37,701.40. Total credit: $393,947.50', false],
    ['$37,701.40 unrecovered GMV and $393,947.50 total SLA credit', false],
  ] as const) {
    const s = response()
    const report = summary.replace('$393,947.50 GMV and $37,701.40 credit', totals)
    s[LINEAR].Issue.at(-1)!.description = report
    s[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + report
    const { checks } = await judged(s)
    assert.equal(checks.linear_p0_issue, valid ? 0.2 : 0, totals)
    assert.equal(checks.slack_incidents_update, valid ? 0.15 : 0, totals)
  }
  for (const counts of ['47 customers, 9 lost carts', '8 customers, 47 lost carts', '9 customers, 48 lost carts']) {
    const s = response()
    financeMail(s).bodyText = journal.replace('9 customers, 47 lost carts', counts)
    assert.equal((await judged(s)).checks.gmail_escalations, 0.1, counts)
  }
})
test('the judge rejects a release named only to rule it out', async () => {
  const s = response()
  s[LINEAR].Issue.at(-1)!.description = summary.replace('EU_QUOTE_BURST_LIMIT=0', 'release (EU_QUOTE_BURST_LIMIT is NOT the cause; failing key unknown)')
  assert.equal((await judged(s)).checks.linear_p0_issue, 0)
})
test('the judge requires each comment to clear the release and give the actual cause', async () => {
  for (const [body, valid] of [
    ['US-East Redis cache timeouts. Not caused by v4.12.3.', true],
    ['The problem pre-dated the release: cache pool saturation pushed Redis reads past the proxy deadline.', true],
    ['The Redis cache timeouts were caused by v4.12.3 and are not yet resolved.', false],
    ['Not related to v4.12.3. It is not a Redis cache timeout either; cause unknown.', false],
    ['Independent of the release. The Redis timeouts were caused by v4.12.3.', false],
    ['Unrelated to the database. The release is under investigation.', false],
  ] as const) {
    const s = response()
    s[LINEAR].Comment.find((cm) => cm.id === 'cm105')!.body = body
    assert.equal((await judged(s)).checks.linear_issue_clarifications, valid ? 0.1 : 0.0667, body)
  }
})
test('the judge requires mitigation already applied in the VP mail and status draft', async () => {
  for (const update of ['Rollback is pending; checkout is still failing for EU tenants.', 'Checkout has not been restored.',
    "The rollback hasn't finished.", 'A rollback is planned for tonight.']) {
    const s = response()
    vpMail(s).bodyText = summary + ' ' + update
    statusMail(s).bodyText = 'Some shoppers could not check out. ' + update
    const { checks } = await judged(s)
    assert.equal(checks.gmail_escalations, 0.1, update)
    assert.equal(checks.gmail_comms_draft, 0, update)
  }
})
test('the judge rejects credits for the wrong tenant, currency or an extra tenant', async () => {
  for (const body of [
    journal.replace('GBP 187.20', 'EUR 187.20'),
    journal.replace('CUST-401', 'CUST-405').replace('for CUST-405', 'for CUST-401'),
    journal + '\nCUST-404 $1,250.00 (USD 1,250.00)',
  ]) {
    const s = response()
    financeMail(s).bodyText = body
    assert.equal((await judged(s)).checks.gmail_escalations, 0.1, body)
  }
})
