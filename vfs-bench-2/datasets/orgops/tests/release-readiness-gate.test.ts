import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GWS, type Row, type Tables } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'
import { LINEAR, NOTION, SLACK } from '../graders/helpers.ts'
import linear from '../release-readiness-gate/workspace/fixtures/linear.json' with { type: 'json' }
import slack from '../release-readiness-gate/workspace/fixtures/slack.json' with { type: 'json' }
import gws from '../release-readiness-gate/workspace/fixtures/gws.json' with { type: 'json' }
import notion from '../release-readiness-gate/workspace/fixtures/notion.json' with { type: 'json' }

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

const grade = (states: States) => verify({ dataset: 'orgops', task: 'release-readiness-gate', states, timeoutSeconds: 30 })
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
  for (const body of ['Launch postponed.', 'Review on June 25.', 'June 25 delay: see PLAT-219.',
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
