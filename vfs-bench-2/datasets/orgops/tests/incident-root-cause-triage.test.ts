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
test('mail respects literal equals signs and explicit quoted-printable encoding', async () => {
  const s = response()
  const finance = s[GWS].Message.find((m) => m.id === 'finance-ops')!
  finance.bodyText = journal.replace('GMV $393,947.50', 'GMV=393947.50')
    .replace('credit $37,701.40', 'credit=37701.40').replace('CUST-401 | $5400.00', 'CUST-401=5400')
  assert.equal((await grade(s)).score, 1)
  for (const [id, word] of [['finance-ops', 'CUST-401'], ['vp-eng', 'EU_QUOTE_BURST_LIMIT'], ['status-comms', 'restored']]) {
    const msg = s[GWS].Message.find((m) => m.id === id)!
    msg.bodyText = msg.bodyText.replace(/=(?!\r?\n)/g, '=3D')
      .replace(word, '=' + word.charCodeAt(0).toString(16) + word.slice(1))
    s[GWS].MessageHeader.push({ messageId: id, name: 'Content-Transfer-Encoding', value: 'quoted-printable' })
  }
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
test('clarifications explicitly distinguish the local cause from the release', async () => {
  const s = response()
  s[LINEAR].Comment = s[LINEAR].Comment.filter((cm) => cm.id === 'cm105')
  const comment = s[LINEAR].Comment[0]!
  for (const [clause, valid] of [
    ['Separate from v4.12.3.', true], ['v4.12.3 did not cause these timeouts.', true],
    ["The deploy didn't trigger the issue.", true], ['Independent of the release.', true],
    ['Not caused by v4.12.3.', true], ['The problem pre-dated the release.', true],
    ['A pre-existing pool timeout from before the deploy.', true],
    ['This does not stem from EU_QUOTE_BURST_LIMIT.', true], ['No connection with the checkout incident.', true],
    ['The EU v4.12.3 rollout did not cause these timeouts.', true],
    ['This backlog predates the June 18 EU v4.12.3 rollout.', true],
    ['The EU v4.12.3 zero quote limit did not cause these rejections.', true],
    ['The Redis cache timeouts were caused by v4.12.3 and are not yet resolved.', false],
    ['Caused by v4.12.3: no connection from pool.', false], ["v4.12.3 caused it. It isn't fixed.", false],
    ["The pool wasn't healthy during the release.", false], ['This is not unrelated to v4.12.3.', false],
    ['Unrelated to the database. The release is under investigation.', false],
    ['Independent of the release. The Redis timeouts were caused by v4.12.3.', false],
  ] as const) {
    comment.body = 'US-East Redis cache timeouts. ' + clause
    assert.equal((await grade(s)).checks.linear_issue_clarifications, valid ? 0.0333 : 0, clause)
  }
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
test('VP escalation requires mitigation and the unrecovered cart count', async () => {
  for (const body of [summary, summary.replace('forty-seven unrecovered', '60 unrecovered') + ' Rollback complete.']) {
    const s = response()
    s[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = body
    assert.equal((await grade(s)).checks.gmail_escalations, 0.1)
  }
})
test('VP and status copy require affirmative mitigation', async () => {
  const s = response()
  const vp = s[GWS].Message.find((m) => m.id === 'vp-eng')!
  const draft = s[GWS].Message.at(-1)!
  for (const update of ['Checkout has not been restored.', 'Not yet restored.', 'Rollback has not completed.',
    'Service is not restored.', "The rollback hasn't finished."]) {
    vp.bodyText = summary + '. ' + update
    draft.bodyText = 'Checkout failed. ' + update
    const { checks } = await grade(s)
    assert.equal(checks.gmail_escalations, 0.1, update)
    assert.equal(checks.gmail_comms_draft, 0, update)
  }
})

test('dates and times do not count as customers or carts, and qualified labels bind totals', async () => {
  const s = response()
  const finance = s[GWS].Message.find((m) => m.id === 'finance-ops')!
  for (const [counts, valid] of [
    ['Report from 2026/09/18 at 09:47:00', false], ['Update at 09:47', false],
    ['Report from 2026-09-18T09:47:00Z', false],
    ['47 carts reported on 2026/09/18', false], ['9 customers at 10:47', false],
    ['Customers (unique): 9. Lost carts (one-time) = 47', true],
    ['Customers (unique): 47. Lost carts (one-time) = 9', false],
  ] as const) {
    finance.bodyText = journal.replace('9 customers, 47 lost carts', counts)
    assert.equal((await grade(s)).checks.gmail_escalations, valid ? 0.2 : 0.1, counts)
  }
})

test('reports bind GMV and credit to the correct amounts in either order', async () => {
  const s = response()
  for (const [totals, valid] of [
    ['GMV: $393,947.50. Total credit: $37,701.40', true],
    ['$393,947.50 unrecovered GMV and $37,701.40 total SLA credit', true],
    ['GMV: $37,701.40. Total credit: $393,947.50', false],
    ['Credit: $393,947.50. Estimate $37,701.40', false],
    ['GMV: $37,701.40. Estimate $393,947.50', false],
    ['GMV (USD): $37,701.40. Total credit (USD): $393,947.50', false],
    ['$37,701.40 unrecovered GMV and $393,947.50 total SLA credit', false],
  ] as const) {
    const report = summary.replace('$393,947.50 GMV and $37,701.40 credit', totals)
    s[LINEAR].Issue.at(-1)!.description = report
    s[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + report
    s[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = report + ' Rollback complete.'
    s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText =
      journal.replace('GMV $393,947.50. Total credit $37,701.40', totals)
    const { checks } = await grade(s)
    assert.equal(checks.linear_p0_issue, valid ? 0.2 : 0, totals)
    assert.equal(checks.slack_incidents_update, valid ? 0.15 : 0, totals)
    assert.equal(checks.gmail_escalations, valid ? 0.2 : 0, totals)
  }
})

test('Finance accepts labeled totals alongside individual tenant cart counts', async () => {
  const s = response()
  s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText =
    journal.replace('9 customers, 47 lost carts', 'Customers affected: nine. Unrecovered carts: **47**') +
    '\nCUST-419 had 2 carts and receives no credit.'
  assert.equal((await grade(s)).score, 1)
  s[GWS].Message.find((m) => m.id === 'finance-ops')!.bodyText =
    journal.replace('9 customers, 47 lost carts', '9 tenants and 47 unrecovered storefront carts') +
    '\nCUST-419 had 2 unrecovered carts.'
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

test('Linear, Slack and VP escalation each require the selected review date and time', async () => {
  for (const [time, valid] of [
    ['2026-06-25 14:15\u201315:00 UTC', true], ['June 25 14:15 to 15:00', true], ['June 25 2:15\u201303:00 pm', true],
    ['2026-06-25T14:15:00.000Z\u20132026-06-25T15:00:00.000Z', true],
    ['2026-06-25T14:15:00+00:00 to 2026-06-25T15:00:00+00:00', true],
    ['2026-06-25T14:15:00+0000 to 2026-06-25T15:00:00+0000', true],
    ['2026-06-25T14:15:00Z - 2026-06-25 15:00:00Z', true],
    ['2026-06-25T16:15:00+02:00-2026-06-25T17:00:00+02:00', true],
    ['June 25, 2026, 2:15 p.m. - 3:00 p.m. UTC', true],
    ['June 25 2:15:00 PM - 3:00:00 PM UTC', true], ['June 25 2:15-3:00 pm UTC', true],
    ['June 25 14:15 GMT through 15:00 GMT', true],
    ['2026-06-25T14:15:00+02:00 to 2026-06-25T15:00:00Z', false],
    ['2026-06-25T14:15:00Z-2026-06-25T15:00:00-0400', false],
    ['2026-06-25T14:15:00.500Z-2026-06-25T15:00:00Z', false],
    ['2026-06-25T14:15:00Z-2026-06-25T15:00:00.0001Z', false],
    ['Available June 25. Booked 2026-06-24T14:15:00Z-2026-06-24T15:00:00Z', false],
    ['2026-06-25 14:15Z to 2026-06-24 15:00Z', false],
    ['June 25 2:15-3:00 a.m. UTC', false], ['June 25 2:15 a.m. - 3:00 p.m. UTC', false],
    ['June 25 14:15 UTC+2 to 15:00 UTC', false], ['June 25 14:15-15:00 UTC-4', false],
    ['June 25 14:15 ET to 15:00', false], ['June 25 14:15-15:30 UTC', false],
    ...['ET', 'PT', 'CT', 'MT', 'EDT', 'CST', 'BST', 'CEST', 'CET', 'IST', 'JST', 'ADT', 'SGT', '(UTC+2)',
      'America/New_York', 'Europe/Paris'].map((zone) => ['June 25 14:15-15:00 ' + zone, false] as const),
    ['June 24 14:15-15:00 UTC', false], ['June 23 14:15-15:00 UTC', false], ['June 25 14:15-15:15 UTC', false], ['', false],
  ] as const) {
    const state = response()
    const report = summary.replace(review, time)
    state[LINEAR].Issue.at(-1)!.description = report
    state[SLACK].Message.at(-1)!.text = 'PLAT-115 ' + report
    state[GWS].Message.find((m) => m.id === 'vp-eng')!.bodyText = report + ' Rollback complete.'
    const { checks } = await grade(state)
    assert.equal(checks.linear_p0_issue, valid ? 0.2 : 0, time)
    assert.equal(checks.slack_incidents_update, valid ? 0.15 : 0, time)
    assert.equal(checks.gmail_escalations, valid ? 0.2 : 0.1, time)
  }
})
