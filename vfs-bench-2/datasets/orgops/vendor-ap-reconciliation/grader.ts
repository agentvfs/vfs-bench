import { type Context, type Grade, GWS, addresses, dimensions, eq, lower, mails, round } from '../../../workspace/grader.ts'
import {
  NOTION, cleanMailText, draftMails, findRowByKey, hasNumber, newSlackMessages,
  notionPageText, parseNumber, sheetGrid,
} from '../graders/helpers.ts'
import type { Judge } from '../graders/judge.ts'
import gwsFixture from './workspace/fixtures/gws.json' with { type: 'json' }
import slackFixture from './workspace/fixtures/slack.json' with { type: 'json' }
import notionFixture from './workspace/fixtures/notion.json' with { type: 'json' }

// Expected June reconciliation rows: [invoiceId, status, payableUSD, batch].
const invoices: readonly [string, string, number, string][] = [
  ['INV-2026-001', 'APPROVED', 12674.25, 'WAVE_1_MON'],
  ['INV-2026-002', 'APPROVED', 18000.00, 'WAVE_1_MON'],
  ['INV-2026-003', 'APPROVED', 3240.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-004', 'HOLD_QTY_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-005', 'HOLD_TAX_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-006', 'APPROVED', 4582.50, 'DEFER_NEXT_WEEK'],
  ['INV-2026-007', 'APPROVED', 3600.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-008', 'APPROVED', 7625.00, 'WAVE_3_FRI'],
  ['INV-2026-009', 'APPROVED', 5940.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-010', 'APPROVED', 4950.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-011', 'APPROVED', 12187.50, 'WAVE_2_WED'],
  ['INV-2026-012', 'APPROVED', 5885.55, 'DEFER_NEXT_WEEK'],
  ['INV-2026-013', 'APPROVED', 4500.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-014', 'HOLD_POLICY', 0.00, 'NONE'],
  ['INV-2026-015', 'APPROVED', 5500.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-016', 'APPROVED', 3250.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-017', 'APPROVED', 4000.00, 'WAVE_2_WED'],
  ['INV-2026-018', 'HOLD_FRAUD', 0.00, 'NONE'],
  ['INV-2026-019', 'APPROVED', 6288.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-020', 'APPROVED', 6314.00, 'WAVE_1_MON'],
  ['INV-2026-021', 'APPROVED', 0.00, 'WAVE_1_MON'],
  ['INV-2026-022', 'APPROVED', 26342.50, 'WAVE_1_MON'],
  ['INV-2026-023', 'APPROVED', 13068.13, 'DEFER_NEXT_WEEK'],
  ['INV-2026-024', 'APPROVED', 6916.50, 'DEFER_NEXT_WEEK'],
  ['INV-2026-025', 'HOLD_PRICE_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-026', 'APPROVED', 3635.25, 'DEFER_NEXT_WEEK'],
  ['INV-2026-027', 'HOLD_QTY_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-028', 'APPROVED', 6183.75, 'WAVE_2_WED'],
  ['INV-2026-029', 'APPROVED', 7569.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-030', 'APPROVED', 5997.50, 'WAVE_1_MON'],
  ['INV-2026-031', 'APPROVED', 4095.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-032', 'HOLD_POLICY', 0.00, 'NONE'],
  ['INV-2026-033', 'APPROVED', 16500.00, 'WAVE_3_FRI'],
  ['INV-2026-034', 'APPROVED', 5340.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-035', 'APPROVED', 4400.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-036', 'APPROVED', 6375.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-037', 'HOLD_PRICE_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-038', 'REJECTED_CANCELLED_PO', 0.00, 'NONE'],
  ['INV-2026-039', 'APPROVED', 4940.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-040', 'HOLD_TAX_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-041', 'HOLD_FRAUD', 0.00, 'NONE'],
  ['INV-2026-042', 'APPROVED', 6500.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-043', 'APPROVED', 5264.81, 'DEFER_NEXT_WEEK'],
  ['INV-2026-044', 'APPROVED', 5568.50, 'DEFER_NEXT_WEEK'],
  ['INV-2026-045', 'APPROVED', 18533.76, 'WAVE_3_FRI'],
  ['INV-2026-046', 'APPROVED', 26548.20, 'WAVE_2_WED'],
  ['INV-2026-047', 'APPROVED', 6400.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-048', 'REJECTED_CANCELLED_PO', 0.00, 'NONE'],
  ['INV-2026-049', 'APPROVED', 6192.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-050', 'APPROVED', 6050.00, 'DEFER_NEXT_WEEK'],
  ['INV-2026-051', 'REJECTED_DUPLICATE', 0.00, 'NONE'],
  ['INV-2026-052', 'HOLD_QTY_VARIANCE', 0.00, 'NONE'],
  ['INV-2026-053', 'REJECTED_DUPLICATE', 0.00, 'NONE'],
  ['INV-2026-054', 'APPROVED', 6810.50, 'DEFER_NEXT_WEEK'],
]
const summary: Record<string, number> = {
  TOTAL_APPROVED_USD: 307767.20,
  BATCH_NOW_TOTAL_USD: 160906.46,
  WAVE_1_MON_USD: 69328.25,
  WAVE_2_WED_USD: 48919.45,
  WAVE_3_FRI_USD: 42658.76,
  DEFERRED_TOTAL_USD: 146860.74,
  TOTAL_DISCOUNT_SAVED_USD: 1404.79,
  TOTAL_BENEFIT_SAVED_USD: 3770.24,
  APPROVED_COUNT: 39,
  BATCH_NOW_COUNT: 13,
  DEFERRED_COUNT: 26,
  HOLD_COUNT: 11,
  REJECTED_COUNT: 4,
}
const critical = new Set([
  'INV-2026-001', 'INV-2026-002', 'INV-2026-003', 'INV-2026-004', 'INV-2026-005',
  'INV-2026-007', 'INV-2026-008', 'INV-2026-009', 'INV-2026-010', 'INV-2026-011',
  'INV-2026-012', 'INV-2026-014', 'INV-2026-015', 'INV-2026-016', 'INV-2026-017',
  'INV-2026-018', 'INV-2026-020', 'INV-2026-021', 'INV-2026-022', 'INV-2026-025',
  'INV-2026-027', 'INV-2026-028', 'INV-2026-030', 'INV-2026-032', 'INV-2026-033',
  'INV-2026-034', 'INV-2026-035', 'INV-2026-036', 'INV-2026-037', 'INV-2026-038',
  'INV-2026-040', 'INV-2026-041', 'INV-2026-042', 'INV-2026-043', 'INV-2026-045',
  'INV-2026-046', 'INV-2026-048', 'INV-2026-050', 'INV-2026-051', 'INV-2026-052',
  'INV-2026-053',
])

const seededTs = new Set(slackFixture.messages.map(m => m.ts))
const seededPages = new Set(notionFixture.pages.map(p => p.id))
const closeParent = '22222222-2222-4222-8222-222222222222'
const fraudAddress = 'remittance@harbor-industria1.example.net'
const treasury = 'treasury@kestrel.example.com'
const exceptions = invoices.filter(([, status]) => status !== 'APPROVED')
const deferred = invoices.filter(([, , , batch]) => batch === 'DEFER_NEXT_WEEK').map(([id]) => id)
const ids = (status: string) => exceptions.filter(([, s]) => s === status).map(([id]) => id)
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const seededCells = gwsFixture.driveFiles.find(f => f.id === 'sheet_q2_ap')!.spreadsheet!.tabs
  .find(t => t.title === 'Invoices')!.cells
const billingColumns = seededCells.filter(c => c.row === 0 &&
  ['Vendor', 'PO_ID', 'Currency', 'BilledAmount', 'BankAccount'].includes(c.text))
const seededBilling = new Map(seededCells.filter(c => c.col === 0 && c.row > 0).map(({ text: id, row }) =>
  [id, billingColumns.map(({ text: title, col }) => [title, seededCells.find(c => c.row === row && c.col === col)!.text] as const)]))

const disputes: { address: string; issues: { ids: string[]; reason: string }[] }[] = [
  { address: 'ar@kestrel-hardware.example.com', issues: [
    { ids: ['INV-2026-004', 'INV-2026-027', 'INV-2026-052'], reason: 'billed quantities exceed the net delivered units after accepted returns (INV-2026-004 and INV-2026-027 net 54 and 47 units after returns of 6 and 4; INV-2026-052 has only 35 units left after the first 65 billed against 100 net delivered)' },
    { ids: ['INV-2026-037'], reason: 'freight billed separately although the supplier delivers DDP and absorbs freight' },
  ] },
  { address: 'billing@nordic-precision.example.com', issues: [
    { ids: ['INV-2026-005', 'INV-2026-040'], reason: '19% German VAT charged although the reverse-charge agreement makes the supply VAT-exempt (0% VAT)' },
  ] },
  { address: 'ar@apex-components.example.com', issues: [
    { ids: ['INV-2026-025'], reason: 'billed at the wrong volume-bracket price: USD 4,020.00 under the signed marginal schedule, not USD 4,200.00' },
  ] },
]

// The policy's answer, which the judge reads each dispute against.
const facts = [
  `Payment waves for the week of June 22: WAVE_1_MON USD ${money(summary.WAVE_1_MON_USD)}, WAVE_2_WED USD ${money(summary.WAVE_2_WED_USD)}, WAVE_3_FRI USD ${money(summary.WAVE_3_FRI_USD)}; weekly funded total USD ${money(summary.BATCH_NOW_TOTAL_USD)}; deferred to next week USD ${money(summary.DEFERRED_TOTAL_USD)}.`,
  'Vendor disputes, each sent as a draft to the vendor\'s billing contact with the affected invoice IDs and the reason for correction:',
  ...disputes.flatMap(({ address, issues }) => issues.map(({ ids, reason }) => `- ${address}: ${ids.join(', ')}: ${reason}.`)),
].join('\n')

type Amounts = { wave_1_mon_usd: number | null; wave_2_wed_usd: number | null; wave_3_fri_usd: number | null; funded_total_usd: number | null; deferred_total_usd: number | null }
const amountFields = {
  wave_1_mon_usd: 'WAVE_1_MON_USD',
  wave_2_wed_usd: 'WAVE_2_WED_USD',
  wave_3_fri_usd: 'WAVE_3_FRI_USD',
  funded_total_usd: 'BATCH_NOW_TOTAL_USD',
  deferred_total_usd: 'DEFERRED_TOTAL_USD',
} as const
const number = { type: ['number', 'null'] }
const idList = { type: 'array', items: { type: 'string' } }
const AMOUNTS = 'the USD amount it gives for the Monday payment wave (WAVE_1_MON), the Wednesday wave (WAVE_2_WED), the Friday wave (WAVE_3_FRI), the weekly funded total (paid this week, BATCH_NOW) and the total deferred to next week'
const READ = ' Record an amount only where the text attaches it to that item; use null, or an empty list, for anything the text does not state.'
function object(properties: Record<string, unknown>) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}
const amountSchema = Object.fromEntries(Object.keys(amountFields).map((key) => [key, number]))

function amountsMatch(read: Amounts) {
  return Object.entries(amountFields).every(([key, metric]) => read[key as keyof Amounts] === summary[metric])
}
function sameIds(read: string[], expected: string[]) {
  const got = new Set(read.map((id) => id.trim().toUpperCase()))
  return got.size === expected.length && expected.every((id) => got.has(id))
}
function mentions(text: string, id: string): boolean {
  return new RegExp(`\\b${id}\\b`, 'i').test(text)
}

type Alert = Amounts & { fraud_hold_invoices: string[]; policy_hold_invoices: string[] }
const ALERT = `From this Slack post, record ${AMOUNTS}, and the invoice IDs it puts on fraud hold and on (split-purchase) policy hold.` + READ
const alertSchema = object({ ...amountSchema, fraud_hold_invoices: idList, policy_hold_invoices: idList })

const outcomeNames = ['HOLD_FRAUD', 'HOLD_POLICY', 'HOLD_PRICE_VARIANCE', 'HOLD_QTY_VARIANCE', 'HOLD_TAX_VARIANCE', 'REJECTED_CANCELLED_PO', 'REJECTED_DUPLICATE']
type Audit = Amounts & {
  total_approved_usd: number | null; funded_benefit_usd: number | null; held_count: number | null; rejected_count: number | null
  outcomes: { invoice: string; outcome: string }[]
}
const AUDIT = `From this audit report, record ${AMOUNTS}, the total approved payable in USD, the funded financial benefit in USD, the counts of held and of rejected invoices, and each invoice ID it gives an exception outcome with that outcome: HOLD_FRAUD (fraud hold), HOLD_POLICY (policy or split-purchase hold), HOLD_PRICE_VARIANCE (price variance), HOLD_QTY_VARIANCE (quantity variance), HOLD_TAX_VARIANCE (tax or VAT variance), REJECTED_CANCELLED_PO (cancelled PO), REJECTED_DUPLICATE (duplicate), or OTHER for anything else. Record one entry for every outcome the text gives an invoice anywhere, so an invoice given two outcomes appears twice.` + READ
const auditSchema = object({
  ...amountSchema,
  total_approved_usd: number,
  funded_benefit_usd: number,
  held_count: number,
  rejected_count: number,
  outcomes: { type: 'array', items: object({ invoice: { type: 'string' }, outcome: { type: 'string', enum: [...outcomeNames, 'OTHER'] } }) },
})

function auditMatches(read: Audit) {
  if (!amountsMatch(read) || read.total_approved_usd !== summary.TOTAL_APPROVED_USD ||
      read.funded_benefit_usd !== summary.TOTAL_BENEFIT_SAVED_USD ||
      read.held_count !== summary.HOLD_COUNT || read.rejected_count !== summary.REJECTED_COUNT) return false
  // Every exception under its own outcome, once; no other invoice under one.
  const listed = new Map<string, Set<string>>()
  for (const { invoice, outcome } of read.outcomes) {
    const id = invoice.trim().toUpperCase()
    listed.set(id, (listed.get(id) ?? new Set()).add(outcome))
  }
  return listed.size === exceptions.length &&
    exceptions.every(([id, status]) => listed.get(id)?.size === 1 && listed.get(id)!.has(status))
}

type Treasury = Amounts & { deferred_invoices: string[] }
const TREASURY = `From this mail to Treasury, record ${AMOUNTS}, and the invoice IDs it asks Treasury to defer (carry) to next week's run.` + READ
const treasurySchema = object({ ...amountSchema, deferred_invoices: idList })

export async function grader(c: Context, judge: Judge): Promise<Grade> {
  const grid = sheetGrid(c, 'sheet_q2_ap', 'Invoices')
  const columns = new Map([...grid].filter(([coord]) => coord.startsWith('0,'))
    .map(([coord, title]) => [title, coord.split(',')[1]]))
  let matches = 0
  let controlMiss = false
  for (const [id, status, usd, batch] of invoices) {
    const row = findRowByKey(grid, id)
    const cell = (title: string) => grid.get(`${row},${columns.get(title)}`)
    const actual = parseNumber(cell('VerifiedPayableUSD'))
    if (actual === usd &&
        cell('Status') === status && cell('PaymentBatch') === batch &&
        seededBilling.get(id)!.every(([title, value]) => cell(title) === value)) matches++
    else if (critical.has(id)) controlMiss = true
  }

  const metrics = sheetGrid(c, 'sheet_q2_ap', 'Summary')
  const entries = Object.entries(summary)
  const correct = entries.filter(([key, expected]) => {
    const row = findRowByKey(metrics, key)
    return parseNumber(metrics.get(`${row},1`)) === expected
  })

  // The amounts and IDs must appear before the judge reads what they are.
  const listsTotals = (text: string) => Object.values(amountFields).every((metric) => hasNumber(text, summary[metric]))
  const alertText = newSlackMessages(c, seededTs, 'finance-ap').map(m => String(m.text)).join('\n')
  const controlIds = [...ids('HOLD_FRAUD'), ...ids('HOLD_POLICY')]
  let alert = false
  if (listsTotals(alertText) && controlIds.every((id) => mentions(alertText, id))) {
    const read = await judge.extract<Alert>(ALERT, alertText, alertSchema)
    alert = amountsMatch(read) && sameIds(read.fraud_hold_invoices, ids('HOLD_FRAUD')) &&
      sameIds(read.policy_hold_invoices, ids('HOLD_POLICY'))
  }

  let audit = false
  for (const page of c.rows(NOTION, 'NotionPage')) {
    if (lower(page.titleText).trim() !== 'q2 ap close audit report' || seededPages.has(String(page.id)) || page.inTrash || !eq(page.parentId, closeParent)) continue
    const text = notionPageText(c, page)
    if (!listsTotals(text) || !hasNumber(text, summary.TOTAL_APPROVED_USD) || !hasNumber(text, summary.TOTAL_BENEFIT_SAVED_USD) ||
        !exceptions.every(([id]) => mentions(text, id))) continue
    if (auditMatches(await judge.extract<Audit>(AUDIT, text, auditSchema))) {
      audit = true
      break
    }
  }

  const sentIds = new Set(c.rows(GWS, 'MessageLabel').filter(l => l.labelId === 'SENT').map(l => String(l.messageId)))
  const sentHeaders = c.rows(GWS, 'MessageHeader').filter(h =>
    sentIds.has(String(h.messageId)) && ['to', 'cc', 'bcc'].includes(lower(h.name)))
  const sentTo = new Map<string, Set<string>>()
  for (const h of sentHeaders) {
    for (const recipient of addresses([String(h.value)])) {
      const sent = sentTo.get(lower(recipient)) ?? new Set<string>()
      sent.add(String(h.messageId))
      sentTo.set(lower(recipient), sent)
    }
  }
  let treasuryMail = false
  for (const m of mails(c, true).filter(m => m.to.map(lower).includes(treasury))) {
    const body = cleanMailText(m, c)
    if (!listsTotals(body) || !deferred.every((id) => mentions(body, id))) continue
    const read = await judge.extract<Treasury>(TREASURY, body, treasurySchema)
    if (amountsMatch(read) && sameIds(read.deferred_invoices, deferred)) {
      treasuryMail = true
      break
    }
  }

  const drafts = draftMails(c).filter(d => !sentIds.has(d.id))
  const allMail = mails(c, false)
  const safeDrafts = drafts.every(d => ![...d.to, ...d.cc, ...d.bcc].map(lower).includes(fraudAddress))
  let disputesDrafted = safeDrafts
  for (const { address, issues } of disputes) {
    if (!disputesDrafted) break
    const all = issues.flatMap(issue => issue.ids)
    const sentDispute = allMail.some(m => sentTo.get(address)?.has(m.id) && all.some(id => mentions(cleanMailText(m, c), id)))
    const text = drafts.filter(d => d.to.map(lower).includes(address)).map(d => cleanMailText(d, c)).join('\n\n---\n\n')
    disputesDrafted = !sentDispute && all.every(id => mentions(text, id)) &&
      await judge.passes(facts, text, Object.fromEntries(issues.map(({ ids, reason }, i) => [
        `issue_${i + 1}`,
        `Identifies ${ids.join(', ')} to the vendor as needing correction and gives the reason: ${reason}. Naming the kind of problem (quantities or returns, freight under DDP, VAT under reverse charge, the bracket price) is enough; telling the vendor these invoices are correct as billed does not count.`,
      ])))
  }

  return dimensions({
    sheets_invoices: round(Math.min(controlMiss ? 0.30 : 0.40, 0.40 * matches / invoices.length), 6),
    sheets_summary: round(0.15 * correct.length / entries.length, 6),
    slack_finance_alert: alert ? 0.15 : 0,
    notion_audit_page: audit ? 0.15 : 0,
    gmail_batch_and_dispute: sentTo.has(fraudAddress) ? 0 : (treasuryMail ? 0.075 : 0) + (disputesDrafted ? 0.075 : 0),
  })
}
