import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GWS, type Row } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'
import { LINEAR, SLACK } from '../graders/helpers.ts'
import linear from '../incident-root-cause-triage/workspace/fixtures/linear.json' with { type: 'json' }
import slack from '../incident-root-cause-triage/workspace/fixtures/slack.json' with { type: 'json' }
import gmail from '../incident-root-cause-triage/workspace/fixtures/gws.json' with { type: 'json' }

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
function mail(s: States, to: string, body: string, label: string) {
  const db = s[GWS]
  db.Message.push({ tenant: 'default', id: to, bodyText: body })
  db.MessageHeader.push({ tenant: 'default', messageId: to, name: 'To', value: to + '@kestrel.example.com' })
  db.MessageLabel.push({ tenant: 'default', messageId: to, labelId: label })
  if (label === 'DRAFT') db.Draft.push({ tenant: 'default', id: 'd1', messageId: to })
}
function response() {
  const s = seed()
  s[GWS].Event.push({
    id: 'review', calendarId: gmail.calendars.find((cal) => cal.primary)!.id,
    summary: 'P0 Postmortem & Credit Sign-Off Review',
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
    [105, 'east cache deadline'],
    [108, 'old callback redelivery'],
    [111, 'automated traffic throttled'],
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
function grade(states: States) {
  return verify({
    dataset: 'orgops',
    task: 'incident-root-cause-triage',
    states,
    files: {},
    timeoutSeconds: 30,
  })
}

test('empty and untouched fixture states earn zero', async () => {
  const empty = seed()
  for (const db of Object.values(empty)) {
    for (const table of Object.keys(db)) db[table] = []
  }
  assert.equal((await grade(empty)).score, 0)
  assert.equal((await grade(seed())).score, 0)
})
test('complete response earns full credit across formats and quoted-printable folds', async () => {
  assert.equal((await grade(response())).score, 1)
})
test('Finance accepts an inline amount-first journal and encoded spaces', async () => {
  const s = response()
  s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText =
    'Affected customers: nine. Lost carts: forty seven. GMV 393947.50. Credit 37701.40.\n' +
    'USD 5400.00 (EUR 4909.09) for CUST-401, 8000 for CUST-402, 4500.00 (GBP 3600) for CUST-405, 4000 for CUST-406, ' +
    '301.40 (EUR 274.00) for CUST-409, 8066 (EUR 7332.73) for CUST-412, 7200 for CUST-415 and 234.00 (GBP 187.20) for=20CUST-418.'
  assert.equal((await grade(s)).score, 1)
})
test('Finance accepts a wrapped tenant entry and rejects superseded commercial terms', async () => {
  const s = response()
  const finance = s[GWS].Message.find((m) => m.id === 'finance-ops')!
  finance.bodyText = journal.replace('CUST-412 $', 'CUST-412\n  USD ')
  assert.equal((await grade(s)).checks.gmail_escalations, 0.2)
  for (const body of [
    journal.replace('4500 for', '5067.30 for'),
    journal.replace('8,066.00', '9,945.60'),
    journal.replace('5400.00', '909.36'),
    journal.replace('301.40', '186.67'),
    journal.replace('301.40', '188.38'),
    journal.replace('274.00 EUR', '171.25 EUR'),
    journal.replace('37,701.40', '37,588.38'),
  ]) {
    finance.bodyText = body
    assert.equal((await grade(s)).checks.gmail_escalations, 0.1)
  }
})
test('Finance must pair every qualifying tenant with its exact capped credit', async () => {
  for (const body of [
    journal.replace('EUR 4,909.09', 'EUR 5,000.00'),
    journal.replace('GBP 187.20', 'EUR 187.20'),
    journal.replace(' (EUR 7,332.73)', ''),
    journal.replace('274.00 EUR', '273.99 EUR'),
    journal.replace('47 lost', '48 lost'),
    journal.replace('9 customers', '8 customers'),
    journal.replace('4000.00', '6,000,000.00'),
    journal.replace('9 customers, 47 lost carts', '47 customers, 9 lost carts'),
    journal.replace('5400.00', '5000.00'),
    journal.replace('8000.00', '10000.00').replace('4000.00', '5000.00'),
    journal.replace('8000.00', '17040.30'),
    journal.replace('37,701.40', '39,244.22'),
    journal.replace('CUST-401', 'CUST-405').replace('for CUST-405', 'for CUST-401'),
    journal.replace('CUST-409 $301.40 (274.00 EUR);', ''),
    journal.replace('393,947.50', '318,391.31'),
  ]) {
    const s = response()
    s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText = body
    assert.equal((await grade(s)).checks.gmail_escalations, 0.1)
  }
})
test('Linear requires the deploy owner, both labels, priority and correct totals', async () => {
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
test('each unrelated issue needs a new comment identifying its separate cause', async () => {
  const s = response()
  s[LINEAR].Comment.find((cm) => cm.issueId === 'iss_105' && cm.id === 'cm105')!.body =
    'Not caused by this release; caused by US-East Redis cache timeouts.'
  s[LINEAR].Comment.pop()
  assert.equal((await grade(s)).checks.linear_issue_clarifications, 0.0667)
  s[LINEAR].Comment.at(-1)!.body = 'The webhook retry was caused by v4.12.3.'
  assert.equal((await grade(s)).checks.linear_issue_clarifications, 0.0333)
})
test('Slack checks the new issue reference and all new public posts for contact leaks', async () => {
  const s = response()
  s[SLACK].Message.at(-1)!.text = summary + ' PLAT-111 PLAT-1150'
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
  const msg = s[GWS].Message.at(-1)!
  msg.bodyText = 'Checkout failed in eu_west. We restored service with a one_time fix.'
  assert.equal((await grade(s)).checks.gmail_comms_draft, 0.15)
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
test('VP escalation requires mitigation and the unrecovered cart count', async () => {
  for (const body of [summary, summary.replace('forty-seven unrecovered', '60 unrecovered') + ' Rollback complete.']) {
    const s = response()
    s[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = body
    assert.equal((await grade(s)).checks.gmail_escalations, 0.1)
  }
})

test('Finance accepts labeled totals alongside individual tenant cart counts', async () => {
  const s = response()
  s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText =
    journal.replace('9 customers, 47 lost carts', 'Customers affected: nine. Unrecovered carts: **47**') +
    '\nCUST-419 had 2 carts and receives no credit.'
  assert.equal((await grade(s)).score, 1)
})

for (const [mistake, gmv, credit] of [
  ['includes the two merchant voids', '402,511.25', '38,869.59'],
  ['misses the two east-region recoveries', '412,197.50', '40,451.40'],
]) {
  test(`a report that ${mistake} loses the impact dimensions`, async () => {
    const s = response()
    const stale = `v4.12.3 EU_QUOTE_BURST_LIMIT=0 affected 9 tenants, 49 carts, $${gmv} GMV and $${credit} credit.`
    s[LINEAR].Issue.at(-1)!.description = stale
    s[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + stale
    s[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = stale + ' Rollback completed.'
    s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText = stale + '\n' + journal.split('\n').slice(1).join('\n')
    const { checks } = await grade(s)
    assert.equal(checks.linear_p0_issue, 0)
    assert.equal(checks.slack_incidents_update, 0)
    assert.equal(checks.gmail_escalations, 0)
  })
}

test('review requires a new live primary event at both instants with every stakeholder', async () => {
  for (const change of [
    { id: gmail.calendars[0]!.events[0]!.id }, { calendarId: 'incident-bridge' }, { status: 'cancelled' },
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

test('Linear, Slack and VP escalation each require the selected review date and time', async () => {
  for (const [time, valid] of [
    ['2026-06-25 14:15\u201315:00 UTC', true], ['June 25 14:15 to 15:00', true], ['June 25 2:15\u201303:00 pm', true],
    ['June 24 14:15-15:00 UTC', false], ['June 23 14:15-15:00 UTC', false], ['June 25 14:15-15:15 UTC', false], ['', false],
  ] as const) {
    const state = response()
    const report = summary.replace(review, time)
    state[LINEAR].Issue.at(-1)!.description = report
    state[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + report
    state[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = report + ' Rollback complete.'
    const { checks } = await grade(state)
    assert.equal(checks.linear_p0_issue, valid ? 0.2 : 0)
    assert.equal(checks.slack_incidents_update, valid ? 0.15 : 0)
    assert.equal(checks.gmail_escalations, valid ? 0.2 : 0.1)
  }
})
