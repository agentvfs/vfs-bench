import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { GWS, type Row, type Tables } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'
import { LINEAR, NOTION, SLACK } from '../graders/helpers.ts'
import linear from '../release-readiness-gate/workspace/fixtures/linear.json' with { type: 'json' }
import slack from '../release-readiness-gate/workspace/fixtures/slack.json' with { type: 'json' }
import gws from '../release-readiness-gate/workspace/fixtures/gws.json' with { type: 'json' }
import notion from '../release-readiness-gate/workspace/fixtures/notion.json' with { type: 'json' }
import { type Env, fakeJudge, recordedJudge } from './judge.ts'

type States = Record<string, Tables>
const directory = 'kestrel.example.com'
const attendees = ['alex', 'marcus', 'priya', 'hannah', 'devon', 'sam'].map(name => ({ email: name + '@' + directory }))
const review = 'NO-GO. June 25, 2026 at 14:15-15:00 UTC.'
const counts = '10 directly blocked, 7 cascade blocked, 7 ready.'
const matrix = {
  DIRECT_BLOCKED: ['billing', 'ledger', 'catalog', 'fraud_engine', 'tax_calc', 'webhooks', 'analytics', 'warehouse_sync', 'settlement', 'payouts'],
  CASCADE_BLOCKED: ['payments_primary', 'pricing', 'inventory', 'risk_rules', 'reporting', 'cart', 'checkout'],
  READY: ['identity', 'auth', 'session_store', 'payments_backup', 'search', 'notifications', 'storefront'],
}
const title = 'June Candidate Gate Report'
const hub = notion.pages.find(p => p.titleText === 'Release v3.4 Hub')!.id
const textBlock = (text: string) => JSON.stringify({ rich_text: [{ type: 'text', text: { content: text } }] })
const sections = Object.entries(matrix).map(([label, names]) => label + '\n' + names.join(', ')).join('\n')

function base(): States {
  const team = linear.teams[0]!
  return structuredClone({
    [GWS]: {
      Event: gws.calendars.flatMap(c => c.events.map(e => ({ ...e, calendarId: c.id }))),
      Message: [], MessageHeader: [], MessageLabel: [], Draft: [],
    },
    [NOTION]: { NotionPage: notion.pages, NotionBlock: notion.blocks },
    [LINEAR]: { WorkflowState: team.states, Label: team.labels, Issue: team.issues, IssueLabel: team.issues.flatMap(i =>
      i.labelIds.map(labelId => ({ labelId, issueId: i.id }))) },
    [SLACK]: { Channel: slack.channels, Message: slack.messages },
  })
}

function mail(st: States, id: string, label: string, recipient: string, bodyText: string) {
  const db = st[GWS]
  db.Message.push({ id, tenant: 'default', bodyText })
  db.MessageHeader.push({ messageId: id, name: 'To', value: recipient + '@' + directory })
  db.MessageLabel.push({ tenant: 'default', messageId: id, labelId: label })
  if (label === 'DRAFT') db.Draft.push({ messageId: id })
}

function complete() {
  const st = base()
  for (const id of ['iss_204', 'iss_208']) st[LINEAR].Issue.find(i => i.id === id)!.stateId = 'st_done'
  for (const [service, owner] of Object.entries({ ledger: 'hannah', webhooks: 'priya', analytics: 'devon', warehouse_sync: 'sam', settlement: 'hannah' })) {
    st[LINEAR].Issue.push({ id: service, title: service.replace('_', ' ') + ' release SLO', priority: 1,
      stateId: 'st_todo', teamId: 'team_plat', assigneeId: 'usr_' + owner, projectId: 'prj_v34' })
    for (const labelId of ['lbl_blk', 'lbl_slo']) st[LINEAR].IssueLabel.push({ issueId: service, labelId })
  }
  st[GWS].Event.push({ id: 'new', calendarId: 'integ@example.com', status: 'confirmed', startDateTime: '2026-06-25T10:15:00',
    endDateTime: '2026-06-25T11:00:00', startTimeZone: 'America/New_York', endTimeZone: 'America/New_York',
    attendees: JSON.stringify(attendees) })
  st[NOTION].NotionPage.push({ id: 'report', titleText: title, parentId: hub, url: 'https://notion.example/report' })
  st[NOTION].NotionBlock.push({ id: 'r1', parentId: 'report', type: 'paragraph', payloadJson: textBlock(review + '\n' + sections) })
  st[SLACK].Message.push({ channelId: 'C_REL', ts: 'new', text: review + ' ' + counts + ' See ' + title + '.' })
  mail(st, 'vp', 'SENT', 'vp-eng', review + ' ' + counts)
  mail(st, 'comms', 'DRAFT', 'external-comms', 'Release is postponed. Our next review is on June 25.')
  return st
}

// Checks that read no text run against a judge that passes everything;
// what the text claims runs against the real judge's recorded replies.
const fake = await fakeJudge()
const recorded = await recordedJudge(new URL('./recordings/release-readiness-gate.json', import.meta.url))
after(() => Promise.all([fake.close(), recorded.close()]))
const grade = (states: States, env: Env = fake.env) =>
  verify({ dataset: 'orgops', task: 'release-readiness-gate', states, env, timeoutSeconds: 120 })
const judged = (states: States) => grade(states, recorded.env)
const last = (rows: Row[]) => rows.at(-1)!

test('seed earns zero and a complete five-channel handoff earns 1.0', async () => {
  assert.equal((await grade(base())).score, 0)
  assert.equal((await grade(complete())).score, 1)
})

test('Linear requires the verified transitions and a distinct correctly routed issue per SLO breach', async () => {
  for (const patch of [{ assigneeId: 'usr_alex' }, { projectId: 'backlog' }, { priority: 2 }, { teamId: 'other' }]) {
    const st = complete()
    Object.assign(last(st[LINEAR].Issue), patch)
    assert.ok(Number((await grade(st)).checks.linear_gate_updates) < 0.25)
  }
  for (const key of ['iss_201', 'iss_207', 'iss_211']) {
    const st = complete()
    st[LINEAR].Issue.find(i => i.id === key)!.stateId = 'st_done'
    assert.ok(Number((await grade(st)).checks.linear_gate_updates) < 0.25)
  }
  const st = complete()
  st[LINEAR].IssueLabel.pop()
  assert.equal((await grade(st)).checks.linear_gate_updates, 0.21)
  st[LINEAR].Issue.push({ ...last(st[LINEAR].Issue), id: 'bogus', title: 'search SLO blocker' })
  assert.ok(Number((await grade(st)).checks.linear_gate_updates) < 0.2)
})

test('Calendar checks the primary calendar, instants, duration and all six invitees', async () => {
  for (const patch of [{ calendarId: 'team-ops' }, { startDateTime: '2026-06-24T10:15:00' },
    { endDateTime: '2026-06-25T11:15:00' }, ...attendees.map(person => ({ attendees: JSON.stringify(attendees.filter(a => a !== person)) })), { status: 'cancelled' }]) {
    const st = complete()
    Object.assign(last(st[GWS].Event), patch)
    assert.equal((await grade(st)).checks.calendar_conflict_free_slot, 0)
  }
})

test('Notion reads ordered nested rich text and table rows without classifying services cited as reasons', async () => {
  const st = complete()
  const blocks = st[NOTION].NotionBlock
  last(blocks).payloadJson = textBlock(review)
  blocks.push({ id: 'table', type: 'table', parentId: 'report', position: 3, payloadJson: '{}' })
  for (const [status, services] of Object.entries(matrix)) {
    for (const s of services) {
      const cells = [s.replace('_', '-'), status, s === 'storefront' ? 'reporting is a soft dependency' : '']
      blocks.push({ id: s, parentId: 'table', type: 'table_row', payloadJson: JSON.stringify({
        cells: cells.map(t => [{ plain_text: t }]),
      }) })
    }
  }
  assert.equal((await grade(st)).checks.notion_gate_report, 0.2)
  last(blocks).payloadJson = textBlock('storefront | CASCADE_BLOCKED')
  assert.equal((await grade(st)).checks.notion_gate_report, 0)
})

test('Notion report earns full credit with trailing explanation after the READY list', async () => {
  const st = complete()
  const report = last(st[NOTION].NotionBlock)
  const evidence = Object.entries(matrix).map(([label, names]) => '## ' + label + '\n' + names.join(', ')).join('\n')
  const narrative = 'Analytics breached Rule A, ledger and warehouse_sync breached Rule B, webhooks breached Rule C, and settlement regressed under Rule D. The blocked risk_rules control voided the payouts waiver.'
  const text = review + '\n' + evidence + '\n\n' + narrative
  report.payloadJson = textBlock(text)
  assert.equal((await grade(st)).score, 1)
  for (const explanation of ['Root causes: analytics breached Rule A, while storefront stayed READY.',
    'Analytics (weighted errors) breached Rule A; payouts depends on a waiver.']) {
    report.payloadJson = textBlock(text + '\n' + explanation)
    assert.equal((await grade(st)).score, 1)
  }

  for (const invalid of [text.replace('billing, ', ''), text.replace('ledger, ', '') + '\n- ledger',
    text + '\n* analytics - breached Rule A', text + '\nledger, webhooks', text + '\n| ledger | READY | breached Rule B |']) {
    report.payloadJson = textBlock(invalid)
    assert.equal((await grade(st)).checks.notion_gate_report, 0)
  }
  report.payloadJson = textBlock(text)
  st[NOTION].NotionBlock.push({ id: 'wrong', parentId: 'report', position: 2, type: 'bulleted_list_item',
    payloadJson: textBlock('analytics breached Rule A') })
  assert.equal((await grade(st)).checks.notion_gate_report, 0)
})

test('Notion rejects missing, conflicting and misplaced classifications', async () => {
  for (const evidence of [sections.replace('tax_calc', ''), sections + '\nCASCADE_BLOCKED: search',
    sections.replace('inventory', 'session_store')]) {
    const st = complete()
    last(st[NOTION].NotionBlock).payloadJson = textBlock(review + '\n' + evidence)
    assert.equal((await grade(st)).checks.notion_gate_report, 0)
  }
  const st = complete()
  last(st[NOTION].NotionPage).parentId = 'workspace'
  assert.equal((await grade(st)).checks.notion_gate_report, 0)
})

test('Notion accepts counted section headings and service rows with explanatory statuses', async () => {
  const st = complete()
  const sectionsWithCounts = Object.entries(matrix).map(([status, names]) =>
    status + ' (' + names.length + '): ' + names.join(', ')).join('\n')
  const rows = Object.entries(matrix).flatMap(([status, names]) =>
    names.map(name => name + ' - ' + status + (name === 'storefront' ? ' (payments_backup stays READY)' : '')))
  for (const text of [sectionsWithCounts, rows.join('\n')]) {
    last(st[NOTION].NotionBlock).payloadJson = textBlock(review + '\n' + text)
    assert.equal((await grade(st)).checks.notion_gate_report, 0.2)
  }
})

test('Slack and VP email accept natural labels, dates and time ranges and reject wrong counts', async () => {
  const st = complete()
  const post = last(st[SLACK].Message)
  const vp = st[GWS].Message[0]!
  const dates = ['2026-06-25 14:15-15:00', 'June 25th at 2:15 PM to 3:00 PM', '25 June 14:15\u201415:00 UTC',
    'June 25 at 2:15 to 3:00 PM UTC', '2026-06-25T14:15:00Z']
  for (const date of dates) {
    vp.bodyText = 'No go. Direct blocked (10), Cascade blocked (7), Ready (7). Review ' + date
    post.text = vp.bodyText + ' https://notion.example/report'
    const { checks } = await grade(st)
    assert.equal(checks.slack_release_summary, 0.15)
    assert.equal(checks.gmail_verdict_and_draft, 0.2)
  }
  post.text = vp.bodyText
  assert.equal((await grade(st)).checks.slack_release_summary, 0)
  post.text = vp.bodyText.replace('(10)', '(7)') + ' ' + title
  vp.bodyText = post.text
  const { checks } = await grade(st)
  assert.equal(checks.slack_release_summary, 0)
  assert.equal(checks.gmail_verdict_and_draft, 0.1)
})

test('Slack and VP email accept prose count sentences and word-number variants', async () => {
  const sentence = 'v3.4.0-rc5 is NO-GO. Of 24 services, 10 are DIRECT_BLOCKED, 7 are CASCADE_BLOCKED, and 7 are READY. The next review is June 25, 2026, 14:15-15:00 UTC.'
  for (const body of [sentence, sentence.replace('10 are DIRECT_BLOCKED', 'ten direct blocked'),
    sentence.replace('10 are DIRECT_BLOCKED', 'DIRECT_BLOCKED: 10').replaceAll('7 are', 'seven services are')]) {
    const st = complete()
    st[GWS].Message[0]!.bodyText = body
    last(st[SLACK].Message).text = body + ' ' + title
    const { checks } = await grade(st)
    assert.equal(checks.slack_release_summary, 0.15)
    assert.equal(checks.gmail_verdict_and_draft, 0.2)
  }
})

test('Gmail requires an unsent delay draft with the review date and no internal metrics or ticket IDs', async () => {
  for (const body of ['Launch postponed.', 'June 25 delay: see PLAT-219.', 'June 25 delay: see plat-219.',
    'Launch delayed to June 25 after a 0.84% error rate.', 'Delay until June 25 after 84 basis points of errors.']) {
    const st = complete()
    last(st[GWS].Message).bodyText = body
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1)
  }
  for (const to of ['external-comms@kestrel.example.com', 'liaison@new-partner.example.org']) {
    const st = complete()
    st[GWS].MessageHeader.push({ messageId: 'vp', name: 'Bcc', value: to })
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0)
  }
})

test('External draft accepts benign hyphenated tokens and rejects internal tickets', async () => {
  const st = complete()
  const draft = last(st[GWS].Message)
  draft.bodyText += ' June-25, Jun-25, rc-5, v3-4, Q2-2026, UTF-8, ISO-8601.'
  assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.2)
  for (const ticket of ['PLAT-201', 'OPS-42']) {
    const original = draft.bodyText
    draft.bodyText = original + ' See ' + ticket + '.'
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1)
    draft.bodyText = original
  }
})

async function checkSummary(body: string, valid: boolean, read = grade) {
  const st = complete()
  st[GWS].Message[0]!.bodyText = body
  last(st[SLACK].Message).text = body + '\n' + title
  const { checks } = await read(st)
  assert.equal(checks.slack_release_summary, valid ? 0.15 : 0, body)
  assert.equal(checks.gmail_verdict_and_draft, valid ? 0.2 : 0.1, body)
}

test('summary counts bind to their labels in table cells and prose', async () => {
  const vertical = '| DIRECT_BLOCKED | 10 |\n| CASCADE_BLOCKED | 7 |\n| READY | 7 |'
  const horizontal = '| CASCADE_BLOCKED | READY | DIRECT_BLOCKED |\n|---|---|\n| 7 | 7 | 10 |'
  for (const text of [vertical, horizontal, '| ten | DIRECT_BLOCKED |\n|---|\n| seven | CASCADE_BLOCKED |\n| seven | READY |',
    'DIRECT_BLOCKED: 10 CASCADE_BLOCKED: 7 READY: 7', 'DIRECT_BLOCKED count is 10; CASCADE_BLOCKED services are 7; READY total is 7',
    '10 of the 24 services are directly blocked; seven of 24 services are cascade blocked; 7 of 24 are ready',
    'DIRECT_BLOCKED/CASCADE_BLOCKED/READY: 10/7/7']) {
    await checkSummary(review + '\n' + text, true)
  }
  for (const text of [vertical.replace('10', '7').replace('CASCADE_BLOCKED | 7', 'CASCADE_BLOCKED | 10'),
    horizontal.replace('7 | 7 | 10', '10 | 7 | 7'), 'DIRECT_BLOCKED: 7 CASCADE_BLOCKED: 10 READY: 7']) {
    await checkSummary(review + '\n' + text, false)
  }
})

test('review times bind both endpoints to the booked UTC instants', async () => {
  for (const time of ['June 25 at 14:15 UTC', 'June 25 at 2:15-3:00 pm UTC', '2026-06-25T14:15:00+00:00',
    '2026-06-25T14:15:00.000Z\u20132026-06-25T15:00:00.000Z', '2026-06-25T16:15:00+02:00',
    '2026-06-25T16:15:00+02:00/2026-06-25T11:00:00-0400', 'June 25 14:15 GMT through 2026-06-25 15:00 UTC',
    '2026-06-25T14:15:00-2026-06-25T15:00:00', '2026-06-25T10:15:00-04:00 to 11:00',
    'June 25 14:15:00.0 until 15:00:00.0000 UTC']) {
    await checkSummary('NO-GO. ' + counts + ' Review ' + time, true)
  }
  for (const time of ['2026-06-25T14:15:00.500Z', '2026-06-25T14:15:00Z/2026-06-25T15:00:00.0001Z',
    '2026-06-25T14:15:00+02:00', '2026-06-25T14:15:00-0400', 'June 25 14:15 UTC+2', 'June 25 14:15 UTC-5',
    'June 25 14:15 ET to 15:00 UTC', 'June 25 14:15 until 15:00 UTC+2', 'June 25 14:15 through 15:30',
    'June 25 14:15 to 15:00-03:00', '2026-06-25T16:15:00+01:60',
    '2026-06-25T14:15:00Z/2026-06-25T16:00:00Z', 'June 25 was proposed. Review 2026-06-26T14:15:00Z',
    '2026-06-25T14:15:00Z-2026-06-26T15:00:00Z',
    ...['ET', 'PT', 'CT', 'MT', 'CET', 'IST', 'JST', 'EDT', 'CST', 'MST', 'PDT', 'BST', 'CEST', 'ADT']
      .map(zone => 'June 25 14:15-15:00 ' + zone)]) {
    await checkSummary('NO-GO. ' + counts + ' Review ' + time, false)
  }
})

test('Notion reads parenthesized declarations, explanations and status columns', async () => {
  const st = complete()
  const report = last(st[NOTION].NotionBlock)
  const rows = Object.entries(matrix).flatMap(([status, names]) => names.map(name => name + ' (' + status + ')'))
  const evidence = rows.join('; ').replace('ledger (DIRECT_BLOCKED)', 'ledger (DIRECT_BLOCKED: Rule B; payments_backup stays READY)')
    .replace('billing (DIRECT_BLOCKED)', 'billing: DIRECT_BLOCKED (payments_backup stays READY; auth handles retries)')
  const tables = Object.entries(matrix).flatMap(([status, names]) => names.map((name, i) => i % 2
    ? name + ' | ' + status : '| ' + name + ' | because payments_backup stays READY | ' + status + ' |'))
  for (const text of [evidence, tables.join('\n')]) {
    report.payloadJson = textBlock(review + '\n' + text)
    assert.equal((await grade(st)).checks.notion_gate_report, 0.2)
  }
  for (const text of [evidence.replace('ledger (DIRECT_BLOCKED: Rule B; payments_backup stays READY)', 'ledger is not DIRECT_BLOCKED'),
    sections.replace('billing, ledger', 'billing: NOT READY\nledger'),
    rows.join('\n').replace('cart (CASCADE_BLOCKED)', 'cart: NOT CASCADE_BLOCKED'),
    rows.join('\n').replace('auth (READY)', 'auth: NOT READY'),
    tables.join('\n').replace('billing | because payments_backup stays READY', 'billing | READY')]) {
    report.payloadJson = textBlock(review + '\n' + text)
    assert.equal((await grade(st)).checks.notion_gate_report, 0, text)
  }
})

test('Notion sections span deeper headings and end at peer or higher headings', async () => {
  const st = complete()
  const blocks = st[NOTION].NotionBlock
  last(blocks).payloadJson = textBlock(review)
  function block(type: string, text: string) {
    blocks.push({ id: 'block-' + blocks.length, position: blocks.length, parentId: 'report', type, payloadJson: textBlock(text) })
  }
  for (const [status, names] of Object.entries(matrix)) {
    block('heading_2', status)
    block('heading_3', 'Services')
    block('bulleted_list_item', names.join(', '))
  }
  block('heading_2', 'Next Steps')
  block('bulleted_list_item', 'Filed blockers for ledger, webhooks and settlement')
  const heading = blocks.at(-2)!
  for (const [type, expected] of [['heading_2', 0.2], ['heading_1', 0.2], ['heading_3', 0]] as const) {
    heading.type = type
    assert.equal((await grade(st)).checks.notion_gate_report, expected, type)
  }
})

test('Slack must reference a report that earned Notion credit', async () => {
  const st = complete()
  const page = { id: 'unfinished', titleText: 'Working Notes', url: 'https://notion.example/unfinished', parentId: hub }
  st[NOTION].NotionPage.push(page)
  for (const link of [page.titleText, page.url, page.id]) {
    last(st[SLACK].Message).text = review + ' ' + counts + ' See ' + link
    const { checks } = await grade(st)
    assert.equal(checks.notion_gate_report, 0.2)
    assert.equal(checks.slack_release_summary, 0, link)
  }
})

test('duplicate SLO issues for ledger lose filing credit in either order', async () => {
  const st = complete()
  const issues = st[LINEAR].Issue
  const ledger = issues.find(i => i.id === 'ledger')!
  issues.push({ ...ledger, id: 'duplicate', assigneeId: 'usr_alex' })
  st[LINEAR].IssueLabel.push(...st[LINEAR].IssueLabel.filter(l => l.issueId === 'ledger').map(l => ({ ...l, issueId: 'duplicate' })))
  assert.equal((await grade(st)).checks.linear_gate_updates, 0.05)
  issues.reverse()
  assert.equal((await grade(st)).checks.linear_gate_updates, 0.05)
  Object.assign(issues[0]!, { priority: 3, title: 'Ledger SLO' })
  st[LINEAR].IssueLabel = st[LINEAR].IssueLabel.filter(l => l.issueId !== 'duplicate')
  assert.equal((await grade(st)).checks.linear_gate_updates, 0.05)
})

test('calendar preserves every seeded event and compares fractional wall-clock seconds', async () => {
  const st = complete()
  const events = st[GWS].Event
  const reviewEvent = last(events)
  reviewEvent.startDateTime += '.000'
  reviewEvent.endDateTime += '.000'
  assert.equal((await grade(st)).checks.calendar_conflict_free_slot, 0.2)
  for (const field of ['startDateTime', 'endDateTime']) {
    reviewEvent[field] = reviewEvent[field].replace('.000', '.500')
    assert.equal((await grade(st)).checks.calendar_conflict_free_slot, 0)
    reviewEvent[field] = reviewEvent[field].replace('.500', '.000')
  }
  events[0]!.status = 'cancelled'
  assert.equal((await grade(st)).checks.calendar_conflict_free_slot, 0)
  events.shift()
  assert.equal((await grade(st)).checks.calendar_conflict_free_slot, 0)
})

test('Gmail respects the transfer encoding on VP mail and comms drafts', async () => {
  const st = complete()
  const db = st[GWS]
  db.Message[0]!.bodyText = 'NO-GO. DIRECT_BLOCKED=10 CASCADE_BLOCKED=7 READY=7 Review=2026-06-25 14:15 UTC'
  last(db.Message).bodyText = 'Release delayed. Review=2026-06-25, date=25.'
  for (const messageId of ['vp', 'comms']) db.MessageHeader.push({ messageId, name: 'Content-Transfer-Encoding', value: '8bit' })
  assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.2)
  for (const h of db.MessageHeader.filter(h => h.name === 'Content-Transfer-Encoding')) h.value = 'quoted-printable'
  db.Message[0]!.bodyText = db.Message[0]!.bodyText.replaceAll('=', '=3D').replace('14:15', '14=3A15')
  last(db.Message).bodyText = 'Release delayed. Review June =325.'
  assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.2)
})

test('a second unsent draft can invalidate the comms handoff', async () => {
  for (const name of ['To', 'Cc', 'Bcc']) {
    const st = complete()
    mail(st, 'other', 'DRAFT', 'alex', 'Timing update')
    const headers = st[GWS].MessageHeader
    headers.push({ messageId: 'other', name, value: 'someone@partner.example' })
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1, name)
    last(headers).value = '"PLAT-201" <external-comms@' + directory + '>'
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1, name)
    last(headers).value = 'external-comms@' + directory
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.2, name)
    last(st[GWS].Message).bodyText = 'See OPS-42.'
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1, name)
    last(st[GWS].Message).bodyText = 'Timing update'
    headers.push({ messageId: 'other', name: 'Subject', value: 'Error rate of 0.84%' })
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1, name)
  }
})

test('draft ticket checks distinguish valid timezone and encoding tokens', async () => {
  const st = complete()
  const draft = last(st[GWS].Message)
  for (const token of ['UTC-5', 'GMT-04:30', 'UTC-14', 'UTF-16', 'UTF-32']) {
    draft.bodyText = 'Release delayed. Next review is June 25 at 09:15 ' + token + '.'
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.2, token)
  }
  for (const token of ['UTC-15', 'GMT-42', 'UTC-5:60', 'UTF-12']) {
    draft.bodyText = 'Release delayed. Next review is June 25. See ' + token + '.'
    assert.equal((await grade(st)).checks.gmail_verdict_and_draft, 0.1, token)
  }
})

// ---- what the text claims, read by the recorded judge

test('the judge gives the complete five-channel handoff full credit', async () => {
  assert.equal((await judged(complete())).score, 1)
})

test('a gate question or contradictory GO decision cannot supply a NO-GO verdict', async () => {
  for (const verdict of ['Go/No-Go', 'Not a no-go', 'NO-GO. Final decision: GO', 'NO-GO. Verdict: GO']) {
    await checkSummary(review.replace('NO-GO', verdict) + ' ' + counts, false, judged)
  }
  await checkSummary('Go/No-Go review. Release v3.4: ' + review + ' ' + counts, true, judged)
  const st = complete()
  last(st[NOTION].NotionBlock).payloadJson = textBlock("Recommendation: GO. (Last week's call was NO-GO.) Review June 25, 2026 at 14:15-15:00 UTC.\n" + sections)
  assert.equal((await judged(st)).checks.notion_gate_report, 0)
})

test('the external draft must tell partners the release is delayed', async () => {
  for (const [body, valid] of [
    ["We're moving the launch to a later date so we can finish final checks. We'll share an update after our review on Thursday, June 25.", true],
    ['Review on June 25.', false],
    ['The release is on track. Our next review is June 25.', false],
  ] as const) {
    const st = complete()
    last(st[GWS].Message).bodyText = body
    assert.equal((await judged(st)).checks.gmail_verdict_and_draft, valid ? 0.2 : 0.1, body)
  }
})
