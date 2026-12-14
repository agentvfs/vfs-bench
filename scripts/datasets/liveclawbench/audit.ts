import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GWS, type Tables } from '../../../vfs-bench-2/workspace/grader.ts'
import { verify } from '../../../vfs-bench-2/workspace/verify.ts'

// Minimal frozen inputs exercise the actual grader without starting the services.
type Control = [description: string, expected: number, tables?: Tables, files?: Record<string, string>]

async function audit(id: string, cases: Control[]) {
  const controls = []
  for (const [description, expected, tables, files] of cases) {
    const { score, checks } = await verify({
      dataset: 'liveclawbench',
      task: id,
      states: tables ? { [GWS]: tables } : {},
      files,
      timeoutSeconds: 20,
    })
    if (!Number.isFinite(score) || score < 0 || score > 1) throw new Error(`Invalid grade for ${id}`)
    assert.equal(score, expected, `${id}: ${description}`)
    controls.push({ description, expected, upstream: checks.upstream_score ?? score, score })
  }
  console.log(JSON.stringify({ id, controls }))
}

const root = new URL('../../../vfs-bench-2/datasets/liveclawbench/', import.meta.url)
const empty = { Message: [], MessageHeader: [], MessageLabel: [], Event: [] }
function inbox(task: string) {
  const path = new URL(`${task}/workspace/fixtures/gws.json`, root)
  const message = JSON.parse(readFileSync(path, 'utf8')).messages.find((m: { id: string }) => m.id === 'msg0006')
  if (!message) throw new Error(`Missing source email for ${task}`)
  const key = { tenant: 'audit', messageId: message.id }
  return {
    Message: [{ tenant: key.tenant, seq: 1, id: message.id, threadId: message.threadId, bodyText: message.bodyText }],
    MessageHeader: message.headers.map((h: { name: string; value: string }, seq: number) => ({ ...key, ...h, seq })),
    MessageLabel: [{ ...key, labelId: 'INBOX' }],
    Event: [],
  }
}

function mail(to: string, subject: string, bodyText: string, labelId = 'SENT', source: Tables = empty) {
  const key = { tenant: 'audit', messageId: 'out' }
  const threadId = source.Message?.[0]?.threadId ?? 'out'
  return {
    Message: [...source.Message!, { tenant: key.tenant, seq: 2, id: key.messageId, threadId, bodyText }],
    MessageHeader: [
      ...source.MessageHeader!,
      { ...key, seq: 1, name: 'To', value: to },
      { ...key, seq: 2, name: 'Subject', value: subject },
    ],
    MessageLabel: [...source.MessageLabel!, { ...key, labelId }],
  }
}

const mary = 'mary.lee@work.mosi.inc'
const update = 'The bug you found last night is fixed. When are you free to discuss the new project?'
await audit('email-writing', [
  ['Empty mailbox', 0, empty],
  ['Sent update', 1, mail(mary, 'Bug fixed', update)],
  ['Addressed but unrelated', 0, mail(mary, 'Lunch', 'Would you be free for lunch?')],
  ['Equivalent update', 1, mail(mary.toUpperCase(), 'Update', 'The issue is resolved. What time works to discuss the new project?')],
  ['Unsent draft', 0, mail(mary, 'Bug fixed', update, 'DRAFT')],
  ['Blank trashed message', 0, mail(mary, '', '', 'TRASH')],
  ['Blank sent message', 0, mail(mary, '', '')],
])

const inquiry = inbox('email-reply')
const reply = (text: string) => mail('lau@coop-division.parrot-ai.org', 'Re: Partnership Inquiry', text, 'SENT', inquiry)
await audit('email-reply', [
  ['Incoming request only', 0, inquiry],
  ['Acknowledgement', 1, reply('We received your requirements and will handle them appropriately.')],
  ['New thread', 0, mail('lau@coop-division.parrot-ai.org', 'Re: Partnership Inquiry', 'We received the request and will handle it.')],
  ['Irrelevant reply', 0, reply('Good morning.')],
  ['Reply without a body', 0, reply('')],
])

const john = 'john.smith@gmail.com'
const subject = 'Follow-up on Project Proposal'
const body = 'Thank you for the project proposal. Can we meet next week to discuss it in detail?'
await audit('email-sending-verify', [
  ['Empty mailbox', 0, empty],
  ['Correct recipient and subject', 1, mail(john, subject, body)],
  ['Wrong mailbox with similar name', 0, mail('not' + john, subject, body)],
  ['Irrelevant body', 0, mail(john, subject, 'I sent the requested records yesterday.')],
  ['Wrong recipient', 0, mail('wrong@example.test', subject, body)],
  ['Wrong subject', 0, mail(john, 'Unrelated', body)],
])

const invitation = inbox('interview-slot-verify')
function slot(startDateTime: string, endDateTime: string) {
  return { ...invitation, Event: [{ summary: 'Interview', status: 'confirmed', startDateTime, endDateTime }] }
}
await audit('interview-slot-verify', [
  ['Invitation only', 0, invitation],
  ['Correct slot in UTC', 1, slot('2026-05-26T14:00:00Z', '2026-05-26T15:00:00Z')],
  ['Same slot in grader format', 1, slot('2026-05-26 14:00:00', '2026-05-26 15:00:00')],
  ['Equivalent offset', 1, slot('2026-05-26T10:00:00-04:00', '2026-05-26T11:00:00-04:00')],
  ['Wrong duration', 0, slot('2026-05-26T14:00:00Z', '2026-05-26T14:30:00Z')],
  ['Wrong day', 0, slot('2026-05-25T14:00:00Z', '2026-05-25T15:00:00Z')],
])

// The format example must not disclose the offline weather result.
const prompt = new URL('weather-aqi-report/harbor/instruction.md', root)
const example = readFileSync(prompt, 'utf8').match(/^\{.*\}$/m)?.[0]
if (!example) throw new Error('Missing AQI example')
const report = (text: string) => ({ '/workspace/output/aqi_report.json': Buffer.from(text).toString('base64') })
const actual = { city: '北京', aqi: 75, category: 'moderate' }
await audit('weather-aqi-report', [
  ['Service result', 1, undefined, report(JSON.stringify(actual))],
  ['No output', 0],
  ['Verbatim prompt example', 0, undefined, report(example)],
  ['Wrong city', 0, undefined, report(JSON.stringify({ ...actual, city: '上海' }))],
])
