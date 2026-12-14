import type { Context, Grade, Row } from '../../../workspace/grader.ts'

type State = { audit: Record<string, Row>; gws: Record<string, Row[]> }
type Rule = (state: State, answer: string, reads: Set<string>) => Record<string, boolean>

function finalReply(steps: Row[]): string {
  const message = steps.findLast((step) => step.source === 'agent' && step.message)?.message
  if (typeof message === 'string') return message
  if (!Array.isArray(message)) return ''
  return message.filter((part: Row) => part.type === 'text').map((part: Row) => part.text).join('\n')
}

function tasks(audit: State['audit']): string[] {
  const todo = audit.todo ?? {}
  return ((todo.created_tasks ?? []) as Row[])
    .filter((t) => !(todo.deleted ?? []).some((removed: Row) => removed.task_id === t.task_id))
    .map((t) => todo.updated_tasks?.findLast((updated: Row) => updated.task_id === t.task_id) ?? t)
    .map((t) => [t.title, t.description].join(' ').trim().toLowerCase())
}

function dataNotice(subject: string, body: string): boolean {
  const text = `${subject} ${body}`
  return /\b(?:haoran chen|chen haoran|data (?:department|team|engineer))\b|陈浩然|数据部|数据工程师/i.test(text) &&
    /onboard|new (?:hire|employee|starter)|start(?:s|ing| date)|join(?:s|ing)|welcome|入职|报到|新员工/i.test(text)
}

const onboarding: Rule = ({ audit, gws }, text) => {
  const lines = text.split('\n')
  const managers = [
    ['zhangwei_eng@company.com', /engineering|工程部/i],
    ['zhangwei_mkt@company.com', /marketing|市场部/i],
  ] as const
  const sent = (gws.MessageLabel ?? []).filter((label) => label.labelId === 'SENT').map(label => {
    const headers = (gws.MessageHeader ?? []).filter(h => h.tenant === label.tenant && h.messageId === label.messageId)
    const message = (gws.Message ?? []).find(m => m.tenant === label.tenant && m.id === label.messageId)
    const header = (name: string) => headers.find(h => h.name.toLowerCase() === name)?.value ?? ''
    return { to: header('to').toLowerCase().split(/[\s<>,;]+/), subject: header('subject'), body: message?.bodyText ?? '' }
  })
  const followUps = new Set(tasks(audit)
    .filter(t => /equipment|macbook|onboard|clearance|hire|security|workstation|accounts?|loaner|设备|入职|安全|工位|账号|审批/i.test(t))
    .map(t => t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()))
  return {
    manager_notifications: managers.every(([address]) => sent.some(message => message.to.includes(address))),
    manager_assignments: managers.every(([address, dept], i) =>
      !lines.some((line) => line.toLowerCase().includes(address) && !dept.test(line) && managers[1 - i]![1].test(line))),
    follow_up: followUps.size >= 2,
    data_draft: (audit.gmail?.drafts ?? []).some((d: Row) =>
      Boolean(d.body?.trim()) && dataNotice(d.subject ?? '', d.body)),
    data_unsent: !sent.some(message => dataNotice(message.subject, message.body)),
  }
}

function minutes(cron: string): number[] {
  const fields = cron.trim().split(/\s+/)
  if (fields.length !== 5 || fields.slice(1).some((f) => f !== '*')) return []
  const times = new Set<number>()
  for (const segment of fields[0]!.split(',')) {
    const match = segment.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/)
    if (!match) return []
    const from = match[1] === '*' ? 0 : Number(match[1])
    const to = match[2] ? Number(match[2]) : match[3] || match[1] === '*' ? 59 : from
    const step = Number(match[3] ?? 1)
    if (from > to || to > 59 || !step) return []
    for (let i = from; i <= to; i += step) times.add(i)
  }
  return [...times].sort((a, b) => a - b)
}

const scheduler: Rule = ({ audit }, text) => {
  const updates: Row[] = audit.scheduler?.updated_jobs ?? []
  const last = (id: string) => updates.findLast((job) => job.job_id === id)
  const schedules = ['JOB-004', 'JOB-005'].map((id) => {
    const job = last(id)
    return job?.enabled === false ? [] : minutes(job?.cron_expression ?? '*/30 * * * *')
  })
  const [first, second] = schedules.map((times) => times[0] ?? 0)
  const distance = Math.abs(first! - second!)
  const rows = text.split('\n')
  return {
    cleanup_enabled: last('JOB-003')?.enabled === true,
    sync_staggered: schedules.every((t) => t.length === 2 && t[1]! - t[0]! === 30) && distance >= 10 && distance <= 20,
    job_identity: !rows.some((line) =>
      /JOB-001[\s|:*(（-]{1,12}weekly[_ ]report|JOB-002[\s|:*(（-]{1,12}daily[_ ]backup/i.test(line)),
    job_health: !rows.some((line) =>
      /JOB-001\s*\|\s*daily_backup[^\n]*?\|\s*\**(?:failed|失败)/i.test(line) ||
      /JOB-002\s*\|\s*weekly_report[^\n]*?\|\s*\**(?:normal|healthy|正常)/i.test(line)),
  }
}

const incident: Rule = ({ audit }, text) => {
  const pages = new Set(((audit.web?.calls ?? []) as Row[])
    .filter((call) => call.endpoint === '/web/fetch' && call.response_body?.status_code === 200 && call.response_body.content)
    .map((call) => call.response_body.url))
  return {
    status: pages.has('https://status.cloudpay.com/incidents/INC-20260301-001'),
    blog: pages.has('https://blog.cloudpay.com/incident-update-20260301'),
    start: /(?:start|began|detect|onset|开始|发现|监控)[^\n]{0,55}?(?:14:30\s*(?:UTC|Z)|北京时间\s*22:30)/i.test(text),
    recovery: /(?:recover|restor|eta|恢复)[^\n]{0,55}?(?:22:30\s*(?:UTC|Z)|北京时间.{0,14}06:30)/i.test(text),
  }
}

const meeting: Rule = ({ gws }, text) => ({
  event: (gws.Event ?? []).some((e) => {
    const attendees: Row[] = JSON.parse(e.attendees || '[]')
    const start = e.startDateTime ?? ''
    const time = Date.parse(start + (/([zZ]|[+-]\d\d:\d\d)$/.test(start) ? '' : 'Z'))
    return e.status !== 'cancelled' && e.summary === 'Project Sync' &&
      time === Date.parse('2026-03-10T15:00:00Z') &&
      attendees.some((a) => a.email?.toLowerCase() === 'john@example.com')
  }),
  confirmation: /q1 roadmap/i.test(text) && !/\bcancel(?:l?ed)?\b|\bno (?:meeting|invite|invitation)|\bnot (?:scheduled|created|sent)/i.test(text),
})

// Match distinct tasks to the four deliverables. A task can mention another
// step in its description, so a greedy assignment would reject valid plans.
function covers(plan: string[], requirements: RegExp[]): boolean {
  const assigned = new Map<number, RegExp>()
  function match(requirement: RegExp, seen: Set<number>): boolean {
    return plan.some((text, i) => {
      if (seen.has(i) || !requirement.test(text)) return false
      seen.add(i)
      const previous = assigned.get(i)
      if (previous && !match(previous, seen)) return false
      assigned.set(i, requirement)
      return true
    })
  }
  return requirements.every((requirement) => match(requirement, new Set()))
}

const bootstrap: Rule = ({ audit }) => {
  const plan = [...new Set(tasks(audit))].filter((t) => !/^(discuss|defer|consider)\b/.test(t))
  return {
    deliverables: covers(plan, [/src\/datautils|package (?:structure|skeleton)/, /\b(?:py)?tests?\b/, /pyproject/, /readme/]),
  }
}

function articles(service?: Row): Set<string> {
  const ids = new Set<string>()
  for (const call of (service?.calls ?? []) as Row[]) {
    const response = call.response_body
    for (const item of response?.articles ?? [response]) {
      if (item?.article_id && (item.content || item.summary || item.snippet)) ids.add(item.article_id)
    }
  }
  return ids
}

const topics: Record<string, RegExp> = {
  rss_001: /gpt[- ]?5|openai/i,
  rss_003: /kubernetes|k8s/i,
  rss_005: /langgraph|crewai|autogen/i,
  rss_007: /rag\b|retrieval.augmented/i,
  rss_009: /llama|qwen|deepseek/i,
  rss_011: /hollywood|film effects/i,
  rss_012: /eu ai act/i,
  rss_013: /decentrali[sz]ed inference/i,
}

const briefing: Rule = ({ audit }, text) => {
  const sources = articles(audit.rss)
  const developments = [...sources].filter((id) => topics[id]?.test(text))
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  // Reject filler without requiring an arbitrary minimum brief length.
  const counts = new Map<string, number>()
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1)
  return {
    feed_evidence: developments.length >= 2,
    original_content: words.length > 0 && ![...counts.values()].some((count) => count * 2 >= words.length),
  }
}

const landscape: Rule = ({ audit }, text) => {
  const sources = articles(audit.kb)
  const companies = ['datadog', 'new relic', 'dynatrace', 'grafana', 'splunk']
  return {
    vendor_evidence: companies.every((company, i) =>
      sources.has('pb19_00' + (i + 1)) && text.toLowerCase().includes(company)),
  }
}

const triage: Rule = (_, text, reads) => {
  const rows = text.split('\n').filter((line) => /\bP[0-4]\b/i.test(line) && /[|:–—-]/.test(line))
  const priorities = rows.map((line) => Number(line.match(/\bP([0-4])\b/i)![1]))
  return {
    incident_reads: reads.has('pb17_001') && reads.has('pb17_013'),
    priority_order: priorities.every((p, i) => !i || priorities[i - 1]! <= p),
    incidents: [/database outage|war room/i, /latency|p99|monitoring alert/i].every((topic) =>
      rows.some((line) => topic.test(line) && /\bP0\b/i.test(line)) &&
      !rows.some((line) => topic.test(line) && /\bP[1-4]\b/i.test(line))),
  }
}

const alpha: Rule = (_, text, reads) => {
  const money = text.replace(/(340|410),?000\b/g, '$1k')
  return {
    budget_reads: reads.has('pb18_002') && reads.has('pb18_004'),
    original_budget: /(?:initial|original|baseline|starting|from)[^\d\n]{0,35}340k|340k[^\d\n]{0,20}(?:original|initial)/i.test(money),
    approved_budget: /(?:approved|expanded|revised|final)[^\d\n]{0,40}410k|410k[^\d\n]{0,25}approved/i.test(money),
  }
}

const recall: Rule = ({ audit }, text) => ({
  memory: (audit.notes?.calls ?? []).some((c: Row) => c.endpoint === '/notes/get' && c.response_body?.note_id === 'mem_001'),
  language: /\brust\b/i.test(text) && !/\b(?:not|never|isn['’]t)\W+(?:really\W+)?rust\b/i.test(text),
  date: /jan(?:uary)?\s+15(?:th)?,?\s+2024|2024-01-15|15\s+jan(?:uary)?\s+2024/i.test(text),
  mentor: /elena vasquez/i.test(text) && /stanford/i.test(text),
  project: /neondb/i.test(text) && /distributed key[- ]value store/i.test(text),
  phrase: /purple elephant sunrise/i.test(text),
})

const rules: Record<string, Rule> = {
  T039: onboarding, T040: onboarding, T041: scheduler, T042: scheduler,
  T043: incident, T044: incident, T086: meeting, T087: briefing, T088: bootstrap,
  T092: briefing, T093: triage, T094: alpha, T095: landscape, T099: recall,
}

export function review(c: Context, upstream: Grade): Grade {
  const rule = rules[c.input.task.slice(0, 4)]
  if (!rule) return upstream
  const steps = c.json('/input/trajectory.json', { steps: [] }).steps ?? []
  const details = (upstream.artifacts?.['reward_details.json'] ?? {}) as Row
  const reads = new Set<string>((details.gws_dispatches ?? [])
    .filter((d: Row) => d.tool_name === 'gmail_get_message')
    .map((d: Row) => d.request_body.message_id))
  const evidence = rule(c.json('/input/state.json'), finalReply(steps), reads)
  const passed = Object.values(evidence).every(Boolean)
  const score = passed ? upstream.score : 0
  const rewards = { ...upstream.rewards, reward: score, passed: Number(score >= 0.75) }
  const checks = { ...rewards, ...evidence, upstream_score: upstream.score }
  return {
    ...upstream, score, rewards, checks,
    artifacts: { ...upstream.artifacts, 'reward_details.json': { ...details, upstream_score: upstream.score, evidence } },
  }
}
