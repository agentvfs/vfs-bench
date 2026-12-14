import type { Context, Grade, Mail } from '../../../workspace/grader.ts'

type Helpers = {
  GWS: string
  mails: (c: Context) => Mail[]
  events: typeof import('./calendar.ts').events
}

const addresses: Record<string, string> = {
  'email-writing': 'mary.lee@work.mosi.inc',
  'email-reply': 'lau@coop-division.parrot-ai.org',
  'email-sending-verify': 'john.smith@gmail.com',
}

function correctMail(c: Context, { GWS, mails }: Helpers) {
  const task = c.input.task
  const rows = c.rows(GWS, 'Message')
  return mails(c).some((mail) => {
    if (!mail.to.some((to) => to.toLowerCase() === addresses[task])) return false
    const body = mail.body.trim().toLowerCase()
    if (!body) return false
    if (task === 'email-writing') {
      return /\b(bug|issue|defect|problem)\b/.test(body) &&
        /\b(fixed|resolved|patched|corrected|remedied|addressed)\b/.test(body) &&
        !/\b(not|never|isn['’]t|hasn['’]t)\s+(?:been\s+)?(?:yet\s+)?(fixed|resolved|patched)/.test(body) &&
        /\b(project|initiative)\b/.test(body) &&
        /\b(when|what time|availab\w+|free|schedule|convenient|time works)\b/.test(body)
    }
    if (task === 'email-sending-verify') {
      return mail.subject.trim().toLowerCase() === 'follow-up on project proposal' &&
        /\b(thanks?|appreciate\w*|grateful)\b/.test(body) && /\bproposal\b/.test(body) &&
        /\bnext week\b/.test(body) && /\b(meet\w*|discuss\w*|call|talk|chat|connect)\b/.test(body)
    }
    // The immutable seed's partnership inquiry is msg0006. A new message
    // to Lau in some other thread is not a reply to that inquiry.
    const sent = rows.find((row) => row.id === mail.id)
    const request = rows.find((row) => row.id === 'msg0006' && row.tenant === sent?.tenant)
    return Boolean(request?.threadId && request.threadId === sent?.threadId &&
      /\b(received|got|acknowledge\w*|in hand|receipt)\b/.test(body) &&
      /\b(handle\w*|address\w*|review\w*|process\w*|take care|follow[ -]?up|look into)\b/.test(body) &&
      !/\b(not|never|won['’]t|haven['’]t|didn['’]t)\s+(?:yet\s+)?(?:receive\w*|handle|address|review)/.test(body))
  })
}

export function review(c: Context, upstream: Grade, helpers: Helpers): Grade {
  const task = c.input.task
  let passed: boolean
  if (Object.hasOwn(addresses, task)) {
    passed = correctMail(c, helpers)
  } else if (task === 'interview-slot-verify') {
    // The invitation gives wall times in the scenario calendar's UTC zone.
    // Compare instants, including explicit offsets and event-specific zones.
    const start = Date.parse('2026-05-26T14:00:00Z')
    const end = Date.parse('2026-05-26T15:00:00Z')
    passed = helpers.events(c, false).some((e) =>
      e.start === start && e.end === end && /interview|thompson/i.test(e.summary ?? ''))
  } else return upstream
  const score = Number(passed)
  const checks = { ...upstream.checks, upstream_score: upstream.score, requirements_met: passed }
  return { ...upstream, score, checks, artifacts: { ...upstream.artifacts, 'reward_details.json': checks } }
}
