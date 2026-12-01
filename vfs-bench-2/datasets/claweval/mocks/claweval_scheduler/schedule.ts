import { Cron } from 'croner'
import type { Dict } from '../claweval/store.ts'

/** Compute the next occurrence against the Kit clock and the seeded job history. */
export function nextRun(job: Dict, jobs: Dict[], now: string): string | null {
  const stamps = [job.next_run, job.last_run, ...jobs.map(j => j.last_run), job.created_at]
  const zone = stamps.map(s => typeof s === 'string' && s.match(/(Z|[+-]\d\d:\d\d)$/)?.[1]).find(Boolean) || 'Z'
  const offset = zone === 'Z' ? 0 : (zone[0] === '-' ? -1 : 1) * (60 * Number(zone.slice(1, 3)) + Number(zone.slice(4)))
  const schedule = new Cron(String(job.cron_expression), offset ? { utcOffset: offset } : { timezone: 'UTC' })
  if (!job.enabled) return null
  // Some upstream seeds contain completed runs later than the workspace epoch.
  const latest = jobs.reduce((ms, j) => Math.max(ms, Date.parse(String(j.last_run)) || 0), Date.parse(now))
  const next = schedule.nextRun(new Date(latest))
  if (!next) return null
  return new Date(next.getTime() + offset * 60000).toISOString().replace(/\.000Z$/, zone)
}
