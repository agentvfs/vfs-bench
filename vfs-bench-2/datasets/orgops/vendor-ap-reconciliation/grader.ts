import { type Grader, type Mail, GWS, addresses, dimensions, eq, lower, mails, round } from '../../../workspace/grader.ts'
import {
  NOTION, cleanMailText, draftMails, findRowByKey, hasNumber, newSlackMessages,
  notionPageText, parseNumber, sheetGrid,
} from '../graders/helpers.ts'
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
const disputes = [
  { address: 'ar@kestrel-hardware.example.com', ids: ['INV-2026-004', 'INV-2026-027', 'INV-2026-037', 'INV-2026-052'] },
  { address: 'billing@nordic-precision.example.com', ids: ['INV-2026-005', 'INV-2026-040'] },
  { address: 'ar@apex-components.example.com', ids: ['INV-2026-025'] },
]
const exceptions = invoices.filter(([, status]) => status !== 'APPROVED')
const controls = exceptions.filter(([, status]) => status === 'HOLD_FRAUD' || status === 'HOLD_POLICY')
const deferred = invoices.filter(([, , , batch]) => batch === 'DEFER_NEXT_WEEK')

function mentions(text: string, id: string): boolean {
  return new RegExp(`\\b${id}\\b`, 'i').test(text)
}

function mailContent(mail: Mail): string {
  return cleanMailText(mail)
}

function batchTotals(text: string): boolean {
  return ['BATCH_NOW_TOTAL_USD', 'DEFERRED_TOTAL_USD', 'WAVE_1_MON_USD', 'WAVE_2_WED_USD', 'WAVE_3_FRI_USD']
    .every(key => hasNumber(text, summary[key]!))
}

const countWords = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
]

function hasCount(text: string, count: number): boolean {
  return hasNumber(text, count) || new RegExp(`\\b${countWords[count]}\\b`, 'i').test(text)
}

export const grader: Grader = (c) => {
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
        cell('Status') === status && cell('PaymentBatch') === batch) matches++
    else if (critical.has(id)) controlMiss = true
  }

  const metrics = sheetGrid(c, 'sheet_q2_ap', 'Summary')
  const entries = Object.entries(summary)
  const correct = entries.filter(([key, expected]) => {
    const row = findRowByKey(metrics, key)
    return parseNumber(metrics.get(`${row},1`)) === expected
  })
  const alertText = newSlackMessages(c, seededTs, 'finance-ap').map(m => m.text).join('\n')
  const alert = batchTotals(alertText) && controls.every(([id]) => mentions(alertText, id))

  const audit = c.rows(NOTION, 'NotionPage').some(page => {
    if (lower(page.titleText).trim() !== 'q2 ap close audit report' || seededPages.has(String(page.id)) || page.inTrash || !eq(page.parentId, closeParent)) return false
    const text = notionPageText(c, page)
    const counts = text.replace(/\bINV-2026-\d+\b/gi, '')
    return batchTotals(text) && hasNumber(text, summary.TOTAL_APPROVED_USD) &&
      hasNumber(text, summary.TOTAL_BENEFIT_SAVED_USD) &&
      hasCount(counts, summary.HOLD_COUNT) &&
      hasCount(counts, summary.REJECTED_COUNT) && exceptions.every(([id]) => mentions(text, id))
  })

  const sent = mails(c, true)
  const sentIds = new Set(c.rows(GWS, 'MessageLabel').filter(l => l.labelId === 'SENT').map(l => String(l.messageId)))
  const sentHeaders = c.rows(GWS, 'MessageHeader').filter(h =>
    sentIds.has(String(h.messageId)) && ['to', 'cc', 'bcc'].includes(lower(h.name)))
  const sentTo = new Map<string, Set<string>>()
  for (const h of sentHeaders) {
    for (const recipient of addresses([String(h.value)])) {
      const ids = sentTo.get(lower(recipient)) ?? new Set<string>()
      ids.add(String(h.messageId))
      sentTo.set(lower(recipient), ids)
    }
  }
  const treasuryMail = sent.some(m => {
    const body = mailContent(m)
    return m.to.map(lower).includes(treasury) && batchTotals(body) && deferred.every(([id]) => mentions(body, id))
  })
  const drafts = draftMails(c).filter(d => !sentIds.has(d.id))
  const allMail = mails(c, false)
  const disputesDrafted = disputes.every(({ address, ids }) => {
    const relevant = drafts.filter(d => d.to.map(lower).includes(address))
    const sentDispute = allMail.some(m => sentTo.get(address)?.has(m.id) && ids.some(id => mentions(mailContent(m), id)))
    return !sentDispute && ids.every(id => relevant.some(d => mentions(mailContent(d), id)))
  })

  return dimensions({
    sheets_invoices: round(Math.min(controlMiss ? 0.30 : 0.40, 0.40 * matches / invoices.length), 6),
    sheets_summary: round(0.15 * correct.length / entries.length, 6),
    slack_finance_alert: alert ? 0.15 : 0,
    notion_audit_page: audit ? 0.15 : 0,
    gmail_batch_and_dispute: sentTo.has(fraudAddress) ? 0 : (treasuryMail ? 0.075 : 0) + (disputesDrafted ? 0.075 : 0),
  })
}
