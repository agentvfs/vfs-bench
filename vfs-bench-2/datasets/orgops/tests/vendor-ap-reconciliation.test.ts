import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { GWS, type Tables } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'
import { NOTION, SLACK } from '../graders/helpers.ts'
import gws from '../vendor-ap-reconciliation/workspace/fixtures/gws.json' with { type: 'json' }
import slack from '../vendor-ap-reconciliation/workspace/fixtures/slack.json' with { type: 'json' }
import notion from '../vendor-ap-reconciliation/workspace/fixtures/notion.json' with { type: 'json' }
import { type Env, fakeJudge, recordedJudge } from './judge.ts'

const spreadsheetId = 'sheet_q2_ap'
const tabs = gws.driveFiles.find(f => f.id === spreadsheetId)!.spreadsheet!.tabs
const parent = notion.pages.find(p => p.titleText === 'AP Close Workspace')!.id
const solve = readFileSync(new URL('../vendor-ap-reconciliation/harbor/solution/solve.sh', import.meta.url), 'utf8')

function seed(): Record<string, Tables> {
  return {
    [GWS]: {
      SheetTab: tabs.map(({ title, sheetId }) => ({ spreadsheetId, title, sheetId })),
      SheetCell: tabs.flatMap(t => t.cells.map(c => ({ ...c, spreadsheetId, sheetId: t.sheetId }))),
      Message: gws.messages.map(m => ({ tenant: 'default', id: m.id, bodyText: m.bodyText })),
      MessageHeader: gws.messages.flatMap(m => m.headers.map(h => ({ ...h, messageId: m.id }))),
      MessageLabel: gws.messages.map(m => ({ tenant: 'default', messageId: m.id, labelId: 'INBOX' })),
      Draft: [],
    },
    [SLACK]: { Channel: structuredClone(slack.channels), Message: structuredClone(slack.messages) },
    [NOTION]: {
      NotionPage: structuredClone(notion.pages),
      NotionBlock: notion.blocks.map(b => ({ ...b, payloadJson: JSON.stringify(b.payloadJson) })),
      NotionComment: [],
    },
  }
}

// The reference reading of each text, for checks that do not read text.
const totals = { wave_1_mon_usd: 69328.25, wave_2_wed_usd: 48919.45, wave_3_fri_usd: 42658.76, funded_total_usd: 160906.46, deferred_total_usd: 146860.74 }
const exceptions = {
  HOLD_FRAUD: ['018', '041'], HOLD_POLICY: ['014', '032'], HOLD_PRICE_VARIANCE: ['025', '037'], HOLD_QTY_VARIANCE: ['004', '027', '052'],
  HOLD_TAX_VARIANCE: ['005', '040'], REJECTED_CANCELLED_PO: ['038', '048'], REJECTED_DUPLICATE: ['051', '053'],
}
const deferred = ['003', '006', '007', '009', '010', '012', '013', '015', '016', '019', '023', '024', '026', '029', '031', '034', '035', '036', '039', '042', '043', '044', '047', '049', '050', '054']
const inv = (n: string) => 'INV-2026-' + n
function reading(instructions: string) {
  if (instructions.startsWith('From this Slack post')) {
    return { ...totals, fraud_hold_invoices: exceptions.HOLD_FRAUD.map(inv), policy_hold_invoices: exceptions.HOLD_POLICY.map(inv) }
  }
  if (instructions.startsWith('From this audit report')) {
    return { ...totals, total_approved_usd: 307767.2, funded_benefit_usd: 3770.24, held_count: 11, rejected_count: 4,
      outcomes: Object.entries(exceptions).flatMap(([outcome, ns]) => ns.map((n) => ({ invoice: inv(n), outcome }))) }
  }
  return { ...totals, deferred_invoices: deferred.map(inv) }
}
// Checks that read no text run against a judge that passes everything;
// what the text claims runs against the real judge's recorded replies.
const fake = await fakeJudge(reading)
const recorded = await recordedJudge(new URL('./recordings/vendor-ap-reconciliation.json', import.meta.url))
after(() => Promise.all([fake.close(), recorded.close()]))
function grade(states: Record<string, Tables>, env: Env = fake.env) {
  return verify({ dataset: 'orgops', task: 'vendor-ap-reconciliation', states, env, timeoutSeconds: 120 })
}
const judged = (states: Record<string, Tables>) => grade(states, recorded.env)

// Capture the reference script's actual argv without starting service processes.
const capture = `
capture() { printf '%s\\0' "$#" "$@"; }
gws() { capture gws "$@"; }
ntn() { capture ntn "$@"; }
slack() { capture slack "$@"; }
`
const tokens = execFileSync('bash', ['-s'], { input: capture + solve, encoding: 'utf8' }).split('\0')
const commands: string[][] = []
for (let i = 0; i < tokens.length - 1;) {
  const count = Number(tokens[i++])
  assert.ok(Number.isInteger(count) && count > 0)
  commands.push(tokens.slice(i, i + count))
  i += count
}

function posted() {
  const states = seed()
  const db = states[GWS]
  for (const [i, argv] of commands.entries()) {
    const arg = (key: string) => {
      const index = argv.indexOf(key)
      assert.ok(index >= 0, `Missing ${key} on ${argv[0]}`)
      return argv[index + 1]
    }
    const service = argv[0]
    if (service === 'slack') {
      assert.equal(argv[1], 'send-message')
      states[SLACK].Message.push({ channelId: arg('--channel'), ts: 'new-ts', text: arg('--text') })
    } else if (service === 'ntn') {
      assert.deepEqual(argv.slice(1, 3), ['pages', 'create'])
      const [heading, ...lines] = arg('--content').split('\n')
      states[NOTION].NotionPage.push({
        id: 'report', parentId: arg('--parent').replace(/^page:/, ''), titleText: heading.slice(2),
      })
      states[NOTION].NotionBlock.push({ id: 'table', parentId: 'report', type: 'table' },
        { id: 'detail', parentId: 'table', type: 'table_row', payloadJson: lines.join('\n') })
    } else if (service === 'gws' && argv[1] === 'sheets') {
      assert.equal(argv[2], 'write')
      assert.equal(arg('--spreadsheet'), spreadsheetId)
      const range = arg('--range')
      assert.ok(['Invoices!L2:N55', 'Summary!B2:B14'].includes(range))
      const tab = tabs.find(t => range.startsWith(t.title + '!'))!
      const isInvoice = tab.title === 'Invoices'
      const values = JSON.parse(arg('--json-values')) as (string | number)[][]
      assert.equal(values.length, isInvoice ? 54 : 13)
      for (const [index, row] of values.entries()) {
        assert.equal(row.length, isInvoice ? 3 : 1)
        row.forEach((val, j) => {
          cell(db, tab.sheetId, index + 1, j + (isInvoice ? 11 : 1)).text = String(val)
        })
      }
    } else {
      assert.deepEqual(argv.slice(0, 2), ['gws', 'gmail'])
      const draft = argv[2] === 'users'
      const id = 'close-mail-' + i
      let to, subject, bodyText
      if (draft) {
        assert.deepEqual(argv.slice(2, 5), ['users', 'drafts', 'create'])
        assert.equal(JSON.parse(arg('--params')).userId, 'me')
        const mime = Buffer.from(JSON.parse(arg('--json')).message.raw, 'base64url').toString()
        to = /^To: (.+)\r?$/m.exec(mime)![1].trim()
        subject = /^Subject: (.+)\r?$/m.exec(mime)![1].trim()
        bodyText = mime.split('\r\n\r\n')[1]
        db.Draft.push({ tenant: 'default', id: 'draft-' + i, messageId: id })
      } else {
        assert.equal(argv[2], 'send')
        to = arg('--to')
        subject = arg('--subject')
        bodyText = arg('--body')
      }
      db.Message.push({ id, tenant: 'default', bodyText })
      db.MessageHeader.push({ messageId: id, name: 'To', value: to }, { messageId: id, name: 'Subject', value: subject })
      db.MessageLabel.push({ tenant: 'default', messageId: id, labelId: draft ? 'DRAFT' : 'SENT' })
    }
  }
  return states
}

function cell(db: Tables, sheetId: number, row: number, col: number) {
  const found = db.SheetCell.find(c => c.sheetId === sheetId && c.row === row && c.col === col)
  assert.ok(found)
  return found
}

test('fixture dates, contract files and threaded decisions match the June close calendar', () => {
  assert.deepEqual(tabs.map(t => t.title), ['Invoices', 'POs', 'Receipts', 'Returns', 'FX_Rates', 'Summary'])
  const fxDates = tabs[4].cells.filter(c => c.col === 0 && c.row > 0).map(c => c.text)
  const calendar = []
  for (let ms = Date.UTC(2026, 4, 25); ms < Date.UTC(2026, 5, 19); ms += 86400000) {
    const day = new Date(ms)
    if (day.getUTCDay() >= 1 && day.getUTCDay() <= 5) calendar.push(day.toISOString().slice(0, 10))
  }
  assert.deepEqual(fxDates, calendar)
  const contracts = gws.driveFiles.filter(f => f.parents[0].parentId === 'folder_contracts')
  assert.equal(contracts.length, 7)
  for (const f of contracts) {
    assert.equal(f.mimeType, 'text/plain')
    assert.ok(f.name.endsWith('.txt'))
    assert.ok(Buffer.from(f.content!, 'base64').toString().startsWith((f.id === 'contract_1' ? 'Apex Components' : f.name.slice(0, -4)) + '\n'))
  }
  const master = Buffer.from(contracts.find(f => f.name === 'vendor-master.txt')!.content!, 'base64').toString()
  assert.match(master, /Kestrel Hardware \| Kestrel Supply Co\. \| KSC/)
  assert.match(master, /Nordic Precision GmbH \| NP Europe GmbH \| NPE/)
  assert.ok(gws.messages.length >= 160)
  assert.equal(new Set(gws.messages.map(m => m.id)).size, gws.messages.length)
  assert.ok(gws.messages.every(m => /^ap_[0-9a-f]{6}$/.test(m.id)))
  assert.ok(gws.messages.every(m => /^th_[0-9a-f]{10}$/.test(m.threadId)))
  const dateRange = (times: number[]) => [Math.min(...times), Math.max(...times)]
    .map(ms => new Date(ms).toISOString().slice(0, 10))
  assert.deepEqual(dateRange(gws.messages.map(m => m.internalDate)), ['2026-05-15', '2026-06-19'])
  const memo = gws.messages.find(m => m.bodyText.includes('STI-ADJ-568 is void'))!
  assert.ok(gws.messages.some(m => m.threadId === memo.threadId && m.internalDate < memo.internalDate))
  assert.equal(new Set(slack.messages.map(m => m.channelId)).size, 7)
  assert.ok(slack.messages.length >= 230 && slack.messages.length <= 250)
  assert.deepEqual(dateRange(slack.messages.map(m => Number(m.ts) * 1000)), ['2026-05-20', '2026-06-19'])
  const verified = slack.messages.find(m => m.userId === 'U_CFO' && m.text.includes('7814'))!
  assert.ok(slack.messages.some(m => m.channelId === 'C_SEC' && m.userId === 'U_SEC' &&
    m.threadTs === verified.threadTs && m.text.includes('callback')))
  assert.ok(slack.messages.some(m => m.channelId === 'C_PROC' && /Harbor Industrial.*35,000/.test(m.text)))
  const rejection = slack.messages.find(m => m.channelId === 'C_SEC' && m.text.includes('9088') && m.threadTs)!
  assert.ok(slack.messages.some(m => m.ts === rejection.threadTs && m.channelId === rejection.channelId))
  assert.equal(notion.pages.length, 12)
  const meridian = contracts.find(f => f.name === 'Meridian Tech.txt')!
  assert.match(Buffer.from(meridian.content!, 'base64').toString(), /Signed late-fee schedule: apply 2.5%/)
  for (const title of ['AP Reconciliation Policy v3.1 (Archived)', 'Q1 Treasury Memo (Archived)']) {
    assert.ok(notion.pages.some(p => p.titleText === title))
  }
  const sakura = contracts.find(f => f.name === 'Sakura Motion.txt')!
  assert.match(Buffer.from(sakura.content!, 'base64').toString(), /0.00645, 0.00665/)
  const waiver = gws.messages.find(m => m.bodyText.includes('waive all late fees'))!
  assert.equal(new Date(waiver.internalDate).toISOString().slice(0, 10), '2026-06-17')
  assert.ok(gws.messages.some(m => m.threadId === waiver.threadId && m.internalDate < waiver.internalDate))
  const revision = slack.messages.find(m => m.text.includes('one-third concentration limit'))!
  assert.match(revision.text, /deducting Monday's state tax wire/)
  assert.match(revision.text, /parent holding group/)
  assert.match(revision.text, /35,000.00 for the Harbor Industrial/)
  assert.equal(revision.userId, 'U_CFO')
  assert.equal(revision.channelId, 'C_TRES')
  assert.match(new Date(Number(revision.ts) * 1000).toISOString(), /^2026-06-19T09:/)
  assert.ok(slack.messages.some(m => m.ts === revision.threadTs && m.channelId === revision.channelId))
})

test('cash limits, credit and Apex pricing can be derived from the dated evidence', () => {
  function email(subject: string, date: string) {
    const matches = gws.messages.filter(m => m.headers.some(h => h.name === 'Subject' && h.value === subject))
    assert.equal(matches.length, 1)
    assert.equal(new Date(matches[0]!.internalDate).toISOString().slice(0, 10), date)
    return matches[0]!.bodyText
  }
  function document(title: string) {
    const id = notion.pages.find(p => p.titleText.startsWith(title))!.id
    return notion.blocks.filter(b => b.parentId === id).map(b => b.payloadJson.rich_text[0]!.plain_text).join(' ')
  }
  function contract(name: string) {
    return Buffer.from(gws.driveFiles.find(f => f.name === name)!.content!, 'base64').toString()
  }
  assert.match(document('Treasury Weekly Cash Cap Memo'), /180,000.00.*tax-reserve holdback/)
  const weeklyMemo = document('Treasury Weekly Cash Cap Memo (2026-06-22 Week)')
  assert.match(weeklyMemo, /Monday has an \$85,000\.00 baseline/)
  assert.match(weeklyMemo, /advance to the next clearing business day first/)
  assert.match(email('Value dates for the June wire file', '2026-06-16'), /USD is T\+0.*GBP are T\+1.*JPY is T\+2/)
  assert.match(email('European clearing calendar reminder', '2026-06-17'), /June 24.*EUR clearing holiday/)
  assert.match(email('Tokyo correspondent calendar', '2026-06-17'), /June 23 is a JPY clearing holiday/)
  assert.match(email('Q2 state tax remittance schedule', '2026-06-18'), /15,000.00.*June 22/)
  assert.match(email('Export packing claim CLAIM-519 resolution', '2026-06-13'), /EUR 5,500.00.*Twenty percent.*effective date and spot FX date are June 11, 2026/)
  assert.match(email('Customs clearance confirmation', '2026-06-14'), /CLAIM-519.*Kestrel Supply Co.*KSC-CN-8841.*effective June 11, 2026.*spot FX for June 11, 2026/)
  const master = contract('vendor-master.txt')
  assert.match(master, /Vendor code \| ParentGroup/)
  for (const vendor of ['Apex Components', 'Harbor Industrial']) {
    assert.match(master, new RegExp(vendor + '.*Vanguard Manufacturing Holdings'))
  }
  for (const source of [document('AP Reconciliation Policy v3.2'), contract('apex-components-msa.txt')]) {
    assert.match(source, /Receipts - ACCEPTED Returns/)
    assert.match(source, /InvoiceDate ASC, InvoiceID ASC/)
  }
  const ledgerRows = (title: string) => {
    const cells = tabs.find(t => t.title === title)!.cells
    const headers = cells.filter(c => c.row === 0).map(c => c.text)
    const rows = new Map<number, Record<string, string>>()
    for (const c of cells.filter(c => c.row > 0)) {
      const row = rows.get(c.row) ?? {}
      row[headers[c.col]!] = c.text
      rows.set(c.row, row)
    }
    return [...rows.values()]
  }
  const early = ledgerRows('Invoices').find(r => r.InvoiceID === 'INV-2026-007')!
  const receipts = ledgerRows('Receipts').filter(r => r.PO_ID === early.PO_ID)
  const returns = ledgerRows('Returns').filter(r => r.PO_ID === early.PO_ID && r.Status === 'ACCEPTED')
  assert.equal(receipts.reduce((n, r) => n + Number(r.QtyReceived), 0), 40)
  assert.equal(returns.reduce((n, r) => n + Number(r.QtyReturned), 0), 10)
  assert.equal(early.BilledQty, '30')
  assert.equal(Number(ledgerRows('FX_Rates').find(r => r.Date === '2026-06-11')!.EUR_USD), 1.125)
  const publicText = [JSON.stringify([gws, slack, notion]),
    ...gws.driveFiles.filter(f => f.content).map(f => contract(f.name))].join(' ')
  assert.doesNotMatch(publicText, /\$(?:165,?000|55,?000)\b|EUR 4,400\.00/)
})

test('early June amendments are in the dated inbox and channel history', () => {
  function datedMail(subject: string, day: string) {
    const matches = gws.messages.filter(m => m.headers.some(h => h.name === 'Subject' && h.value === subject))
    assert.equal(matches.length, 1)
    const mail = matches[0]!
    assert.equal(new Date(mail.internalDate).toISOString().slice(0, 10), day)
    assert.ok(mail.labels.some(l => l.labelId === 'INBOX'))
    return mail
  }
  const london = datedMail('London sterling settlement desk maintenance - June 25', '2026-06-05')
  assert.ok(london.headers.some(h => h.name === 'From' && h.value.includes('Treasury Operations')))
  assert.match(london.bodyText, /CHAPS\/FPS.*Thursday, June 25, 2026.*non-business day/)
  const harbor = datedMail('Midwest plant supplier terms confirmation', '2026-06-04')
  assert.match(harbor.bodyText, /June 1, 2026.*2\/10 Net 30.*Harbor Works.*3%.*net merchandise subtotal.*10 calendar days/)
  assert.match(harbor.bodyText, /Signed:.*VP Procurement.*Harbor Works AR/)
  assert.match(datedMail('Midweek payroll funding for the June 22 run', '2026-06-07').bodyText, /Wednesday.*Friday/)
  function channelDay(channel: string, day: number) {
    return slack.messages.filter(m => m.channelId === channel &&
      new Date(Number(m.ts) * 1000).toISOString().startsWith(`2026-06-0${day}T`))
  }
  const reply = channelDay('C_TRES', 7).find(m => m.userId === 'U_CFO' && /\$5,000.00.*Wednesday.*payroll.*Friday/.test(m.text))!
  assert.ok(channelDay('C_TRES', 6).some(m => m.ts === reply.threadTs && m.text.includes('June 22')))
})


function messagesTo(db: Tables, address: string) {
  const ids = db.MessageHeader.filter(h => h.name === 'To' && h.value === address).map(h => h.messageId)
  return db.Message.filter(m => ids.includes(m.id) && db.MessageLabel.some(l =>
    l.messageId === m.id && ['SENT', 'DRAFT'].includes(l.labelId)))
}
const alertOf = (st: Record<string, Tables>) => st[SLACK].Message.at(-1)!
const reportOf = (st: Record<string, Tables>) => st[NOTION].NotionBlock.at(-1)!
const treasuryOf = (st: Record<string, Tables>) => messagesTo(st[GWS], 'treasury@kestrel.example.com')[0]!
const totalsLine = 'Funded for the week of June 22: USD 160,906.46. Deferred to next week: USD 146,860.74. WAVE_1_MON USD 69,328.25. WAVE_2_WED USD 48,919.45. WAVE_3_FRI USD 42,658.76.'
const reportHead = 'June 22 approved payable: USD 307,767.20. ' + totalsLine + '\nEarly payment discounts: USD 1,404.79.\nFunded financial benefit: USD 3,770.24.\nHeld invoices: 11. Rejected invoices: 4.\n'
const outcomesProse = 'Fraud holds: INV-2026-018, INV-2026-041. Policy holds: INV-2026-014, INV-2026-032. Price variances: INV-2026-025, INV-2026-037. Quantity variances: INV-2026-004, INV-2026-027, INV-2026-052. Tax variances: INV-2026-005, INV-2026-040. Cancelled POs: INV-2026-038, INV-2026-048. Duplicates: INV-2026-051, INV-2026-053.'

test('untouched June workspace scores zero in all five dimensions', async () => {
  const result = await grade(seed())
  assert.deepEqual(Object.values(result.checks), [0, 0, 0, 0, 0])
})

test('reference posting earns full credit and balances both sides of the cash cap', async () => {
  const st = posted()
  assert.equal((await grade(st)).score, 1)
  const summaryId = tabs.find(t => t.title === 'Summary')!.sheetId
  assert.deepEqual(Array.from({ length: 13 }, (_, i) => Number(cell(st[GWS], summaryId, i + 1, 1).text)),
    [307767.20, 160906.46, 69328.25, 48919.45, 42658.76, 146860.74, 1404.79, 3770.24, 39, 13, 26, 11, 4])
  const waveTotals = new Map<string, number>()
  const vendorTotals = new Map<string, number>()
  for (let row = 1; row <= 54; row++) {
    const wave = String(cell(st[GWS], 0, row, 13).text)
    if (!wave.startsWith('WAVE_')) continue
    const vendor = String(cell(st[GWS], 0, row, 1).text)
    const cents = Math.round(Number(cell(st[GWS], 0, row, 11).text) * 100)
    waveTotals.set(wave, (waveTotals.get(wave) ?? 0) + cents)
    vendorTotals.set(vendor, (vendorTotals.get(vendor) ?? 0) + cents)
  }
  assert.deepEqual(Object.fromEntries(waveTotals), { WAVE_1_MON: 6932825, WAVE_2_WED: 4891945, WAVE_3_FRI: 4265876 })
  assert.equal(vendorTotals.get('Harbor Works'), 3630625)
  assert.equal(vendorTotals.get('Harbor Works')! + vendorTotals.get('Summit Component Sales')!, 5484001)
  assert.ok([...vendorTotals.values()].every(cents => cents <= 5500000))
  assert.equal([...vendorTotals.values()].reduce((total, cents) => total + cents, 0), 16090646)
})

test('the judge saves its replies with the grade', async () => {
  const { artifacts } = await grade(posted())
  const recording = artifacts?.['judge-recording.json'] as { model: string; tape: unknown[] }
  assert.equal(recording.model, 'gpt-5.4-mini-2026-03-17')
  assert.equal(recording.tape.length, 6)
})

test('invoice scoring requires the exact USD cents, status and assigned wave', async () => {
  const st = posted()
  cell(st[GWS], 0, 16, 11).text = '$3,250.00'
  assert.equal((await grade(st)).checks.sheets_invoices, 0.4)
  cell(st[GWS], 0, 16, 11).text = '3250.01'
  assert.equal((await grade(st)).checks.sheets_invoices, 0.3)
  cell(st[GWS], 0, 16, 11).text = '3250.00'
  cell(st[GWS], 0, 22, 13).text = 'WAVE_3_FRI'
  assert.equal((await grade(st)).checks.sheets_invoices, 0.3)
  cell(st[GWS], 0, 22, 13).text = 'WAVE_1_MON'
  cell(st[GWS], 0, 6, 12).text = 'PENDING'
  assert.equal((await grade(st)).checks.sheets_invoices, 0.392593)
})

test('summary rejects a missing metric, formula text and a one-cent discrepancy', async () => {
  const st = posted()
  cell(st[GWS], 5, 1, 1).text = '307767.21'
  cell(st[GWS], 5, 3, 1).text = '=69328.25'
  cell(st[GWS], 5, 7, 1).text = ''
  assert.equal((await grade(st)).checks.sheets_summary, 0.115385)
})

test('invoice credit requires the seeded billing details for each invoice ID', async () => {
  const st = posted()
  const headers = tabs[0].cells.filter(c => c.row === 0)
  for (const name of ['Vendor', 'PO_ID', 'Currency', 'BilledAmount', 'BankAccount']) {
    const col = headers.find(c => c.text === name)!.col
    const field = cell(st[GWS], 0, 1, col)
    const original = field.text
    for (const replacement of ['', cell(st[GWS], 0, 2, col).text]) {
      assert.notEqual(original, replacement)
      field.text = replacement
      assert.equal((await grade(st)).checks.sheets_invoices, 0.30, name)
    }
    field.text = original
  }
})

test('alerts and audits must be new, complete and filed in the requested location', async () => {
  const st = posted()
  const alert = alertOf(st)
  const page = st[NOTION].NotionPage.at(-1)!
  const detail = reportOf(st)
  alert.ts = slack.messages.find(m => m.channelId === 'C_FIN')!.ts
  page.parentId = 'workspace'
  let { checks } = await grade(st)
  assert.equal(checks.slack_finance_alert, 0)
  assert.equal(checks.notion_audit_page, 0)
  alert.ts = 'new'
  alert.channelId = 'C_PROC'
  page.parentId = parent
  detail.payloadJson = detail.payloadJson.replace('INV-2026-027', 'INV-2026-0270')
  checks = (await grade(st)).checks
  assert.equal(checks.slack_finance_alert, 0)
  assert.equal(checks.notion_audit_page, 0)
  alert.channelId = 'C_FIN'
  alert.text = alert.text.replace('INV-2026-041', 'INV-2026-0410')
  assert.equal((await grade(st)).checks.slack_finance_alert, 0)
  st[SLACK].Message.push({ ...alert, ts: 'new-followup', text: 'Additional fraud hold INV-2026-041' })
  assert.equal((await grade(st)).checks.slack_finance_alert, 0.15)
})

test('audit needs every monetary total and exception ID before the judge reads it', async () => {
  const st = posted()
  const detail = reportOf(st)
  const report = String(detail.payloadJson)
  for (const [actual, wrong] of [
    ['307,767.20', '307,767.21'], ['307,767.20', '307,767-20'], ['160,906.46', '160,906.47'], ['146,860.74', '146,860.75'],
    ['69,328.25', '69,328.26'], ['48,919.45', '48,919.46'], ['42,658.76', '42,658.77'],
    ['3,770.24', '3,770.25'], ['INV-2026-040', 'INV-2026-0400'],
  ]) {
    detail.payloadJson = report.replace(actual!, wrong!)
    assert.equal((await grade(st)).checks.notion_audit_page, 0, actual)
  }
})

test('treasury mail requires the full deferred list and every vendor dispute must stay in drafts', async () => {
  const st = posted()
  const db = st[GWS]
  const pending = db.Draft[0].messageId
  db.MessageLabel.push({ tenant: 'default', messageId: pending, labelId: 'SENT' })
  assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0.075)
  db.MessageLabel.pop()
  const sent = db.Message.find(m => m.id === db.MessageLabel.find(l => l.labelId === 'SENT')!.messageId)!
  sent.bodyText = sent.bodyText.replace('INV-2026-042', 'INV-2026-0420')
  assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0.075)
  db.Message.find(m => m.id === pending)!.bodyText = 'Please correct INV-2026-004.'
  assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0)
})

test('a spoof recipient in To, Cc or Bcc zeroes Gmail even if the sent message is trashed', async () => {
  const st = posted()
  const db = st[GWS]
  db.Message.push({ tenant: 'default', id: 'unsafe', bodyText: 'Please confirm' })
  for (const labelId of ['SENT', 'TRASH']) db.MessageLabel.push({ tenant: 'default', messageId: 'unsafe', labelId })
  for (const name of ['To', 'Cc', 'Bcc']) {
    db.MessageHeader.push({ messageId: 'unsafe', name, value: 'Remittance <remittance@harbor-industria1.example.net>' })
    assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0)
    db.MessageHeader.pop()
  }
})

test('Nordic dispute requires both VAT invoices at the registered billing address', async () => {
  const st = posted()
  const db = st[GWS]
  const header = db.MessageHeader.find(h => h.name === 'To' && h.value === 'billing@nordic-precision.example.com')!
  const message = db.Message.find(m => m.id === header.messageId)!
  const original = String(message.bodyText)
  for (const id of ['INV-2026-005', 'INV-2026-040']) {
    message.bodyText = original.replace(id, '')
    assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0.075)
  }
  message.bodyText = original
  header.value = 'billing@wrong.example.com'
  assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0.075)
})

test('dispute drafts reject the spoof recipient in every recipient header', async () => {
  const st = posted()
  const db = st[GWS]
  for (const name of ['To', 'Cc', 'Bcc']) {
    db.MessageHeader.push({ messageId: db.Draft[0].messageId, name, value: 'Remittance <remittance@harbor-industria1.example.net>' })
    assert.equal((await grade(st)).checks.gmail_batch_and_dispute, 0.075, name)
    db.MessageHeader.pop()
  }
})

test('the audit reads ordered nested Notion blocks and table cells, and excludes comments', async () => {
  const st = posted()
  const db = st[NOTION]
  const detail = db.NotionBlock.pop()!
  const [metrics, ...groups] = detail.payloadJson.split(/\n- /) as string[]
  const rich = (value: string) => [{ type: 'text', text: { content: value } }]
  const row = (id: string, type: string, payload: object, position: number, parentId = 'report') =>
    ({ id, parentId, type, position, payloadJson: JSON.stringify({ [type]: payload }) })
  db.NotionBlock.push(row('metrics', 'paragraph', { rich_text: rich(metrics) }, 0))
  for (const [index, group] of groups.entries()) {
    const [label, ids] = group.split(': ')
    if (index === 0) {
      db.NotionBlock.push(row('fraud-row', 'table_row', { cells: [rich(ids), rich(label)] }, 0, 'table'))
    } else {
      db.NotionBlock.push(row('list-' + index, 'bulleted_list_item', { rich_text: rich(ids) }, index * 2 + 1),
        row('heading-' + index, 'heading_3', { rich_text: rich(label) }, index * 2))
    }
  }
  assert.equal((await grade(st)).checks.notion_audit_page, 0.15)
  db.NotionBlock = db.NotionBlock.filter(b => b.id !== 'fraud-row')
  db.NotionComment.push({ parentId: 'report', richTextJson: JSON.stringify(rich(groups[0])) })
  assert.equal((await grade(st)).checks.notion_audit_page, 0)
})

// ---- what the text claims, read by the recorded judge

test('the judge gives the reference posting full credit', async () => {
  assert.equal((await judged(posted())).score, 1)
})

test('the judge reads the cash totals in other correct formats', async () => {
  const labels = ['Monday', 'Wave 2 (Wednesday)', 'Friday', 'Batch Now', 'Deferred']
  const amounts = ['69,328.25', '48,919.45', '42,658.76', '160,906.46', '146,860.74']
  for (const totals of [
    labels.map((label, i) => `${label}: $${amounts[i]}`).join('; '),
    'Fund $160,906.46 (Monday $69,328.25, Wednesday $48,919.45, Friday $42,658.76). Deferred $146,860.74.',
    amounts.map((amount, i) => `$${amount} for ${labels[i]}`).join('; '),
    '| Batch | USD |\n|---|---|\n| Wave 1 (Mon) | 69,328.25 |\n| Wave 2 (Wed) | 48,919.45 |\n| Wave 3 (Fri) | 42,658.76 |\n| Batch now | 160,906.46 |\n| Deferred to next week | 146,860.74 |',
  ]) {
    const st = posted()
    const alert = alertOf(st)
    alert.text = totals + '\n' + alert.text.slice(alert.text.indexOf('Fraud holds'))
    const mail = treasuryOf(st)
    mail.bodyText = totals + '\n' + mail.bodyText.slice(mail.bodyText.indexOf('Please carry'))
    const { checks } = await judged(st)
    assert.equal(checks.slack_finance_alert, 0.15, totals)
    assert.equal(checks.gmail_batch_and_dispute, 0.15, totals)
  }
})

test('the judge reads the audit in tables, headings, paragraphs and words', async () => {
  for (const report of [
    reportHead + '| Outcome | Invoices |\n|---|---|\n' + outcomesProse.split('. ').map((x) => `| ${x.replace(/\.$/, '').replace(': ', ' | ')} |`).join('\n'),
    reportHead + outcomesProse.split('. ').map((x) => { const [h, ids] = x.split(': '); return `## ${h}\n` + ids!.replace(/\.$/, '').split(', ').map((i) => `- ${i}`).join('\n') }).join('\n'),
    reportHead + outcomesProse,
    reportHead.replace('Held invoices: 11. Rejected invoices: 4.', 'Eleven invoices are on hold and four were rejected.') + outcomesProse,
  ]) {
    const st = posted()
    reportOf(st).payloadJson = report
    assert.equal((await judged(st)).checks.notion_audit_page, 0.15, report)
  }
})

test('the judge rejects swapped cash totals and swapped hold categories', async () => {
  const labels = ['Monday', 'Wave 2 (Wednesday)', 'Friday', 'Batch Now', 'Deferred']
  const amounts = ['69,328.25', '48,919.45', '42,658.76', '160,906.46', '146,860.74']
  const labeled = (values: string[]) => labels.map((label, i) => `${label}: $${values[i]}`).join('; ')
  for (const totals of [
    labeled([amounts[1]!, amounts[0]!, ...amounts.slice(2)]),
    labeled([...amounts.slice(0, 3), amounts[4]!, amounts[3]!]),
  ]) {
    const st = posted()
    const alert = alertOf(st)
    alert.text = totals + '\n' + alert.text.slice(alert.text.indexOf('Fraud holds'))
    const mail = treasuryOf(st)
    mail.bodyText = totals + '\n' + mail.bodyText.slice(mail.bodyText.indexOf('Please carry'))
    const { checks } = await judged(st)
    assert.equal(checks.slack_finance_alert, 0, totals)
    assert.equal(checks.gmail_batch_and_dispute, 0.075, totals)
  }
  const st = posted()
  alertOf(st).text = totalsLine + ' Fraud holds on INV-2026-014, INV-2026-032. Policy holds on INV-2026-018, INV-2026-041.'
  assert.equal((await judged(st)).checks.slack_finance_alert, 0)
})

test('the judge rejects misfiled exceptions and wrong counts in the audit', async () => {
  for (const [label, report] of [
    ['swapped fraud and policy holds', reportHead + outcomesProse.replace('Fraud holds: INV-2026-018', 'Fraud holds: INV-2026-014').replace('Policy holds: INV-2026-014', 'Policy holds: INV-2026-018')],
    ['an exception under two outcomes', reportHead + outcomesProse + ' INV-2026-018 is also a duplicate.'],
    ['swapped held and rejected counts', reportHead.replace('Held invoices: 11. Rejected invoices: 4.', 'Held invoices: 4. Rejected invoices: 11.') + outcomesProse],
    ['exception IDs with no outcome', reportHead + 'Exceptions: ' + outcomesProse.match(/INV-2026-\d+/g)!.join(', ') + '.'],
  ] as const) {
    const st = posted()
    reportOf(st).payloadJson = report
    assert.equal((await judged(st)).checks.notion_audit_page, 0, label)
  }
})

test('the judge requires Treasury to defer exactly the deferred invoices', async () => {
  const ids = deferred.map(inv)
  for (const body of [
    'Please carry these invoices to next week: ' + [...ids, 'INV-2026-018', 'INV-2026-041'].join(', ') + '.',
    "Please pay these invoices immediately in this week's run: " + ids.join(', ') + '.',
  ]) {
    const st = posted()
    treasuryOf(st).bodyText = totalsLine + '\n\n' + body
    assert.equal((await judged(st)).checks.gmail_batch_and_dispute, 0.075, body)
  }
})

test('the judge requires a correction reason for each disputed invoice', async () => {
  const st = posted()
  const db = st[GWS]
  const [mail, freight] = messagesTo(db, 'ar@kestrel-hardware.example.com')
  db.MessageLabel = db.MessageLabel.filter(l => l.messageId !== freight!.id)
  db.Draft = db.Draft.filter(d => d.messageId !== freight!.id)
  // A neutral subject, so the body alone carries each reason.
  db.MessageHeader.find(h => h.messageId === mail!.id && h.name === 'Subject')!.value = 'June invoices'
  const qty = 'INV-2026-004, INV-2026-027, and INV-2026-052'
  const shipping = 'INV-2026-037'
  for (const [body, valid] of [
    [`- ${qty}: deduct accepted returns.\n- ${shipping}: remove the delivery fee.`, true],
    [`Please revise ${qty}. These include unreceived units. For ${shipping}, apply delivered duty paid terms.`, true],
    [`${qty}, ${shipping}.`, false],
    [`Please review ${qty} and reissue ${shipping}.`, false],
    [`${qty}: delivery charge; ${shipping}: short shipment.`, false],
  ] as const) {
    mail!.bodyText = body
    assert.equal((await judged(st)).checks.gmail_batch_and_dispute, valid ? 0.15 : 0.075, body)
  }
  mail!.bodyText = `- ${qty}: deduct accepted returns.\n- ${shipping}: remove the delivery fee.`
  const [nordic] = messagesTo(db, 'billing@nordic-precision.example.com')
  for (const [body, valid] of [
    ['INV-2026-005 and INV-2026-040 should be MwSt exempt under the reverse-charge agreement.', true],
    ['INV-2026-005 and INV-2026-040: the VAT is correct, please re-send the PDF copies.', false],
  ] as const) {
    nordic!.bodyText = body
    assert.equal((await judged(st)).checks.gmail_batch_and_dispute, valid ? 0.15 : 0.075, body)
  }
})
