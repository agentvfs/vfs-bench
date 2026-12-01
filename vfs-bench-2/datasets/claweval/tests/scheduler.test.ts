import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { nextRun } from '../mocks/claweval_scheduler/schedule.ts'

test('rescheduling uses the job timezone and follows its seeded history', () => {
  const now = '2026-02-26T06:30:00Z'
  const job = { enabled: true, last_run: '2026-03-01T09:00:00+08:00', cron_expression: '0 6 * * 1' }
  assert.equal(nextRun(job, [job], now), '2026-03-02T06:00:00+08:00')
  assert.equal(nextRun({ ...job, enabled: false }, [job], now), null)
  assert.equal(nextRun({ ...job, cron_expression: '*/15 * * * *' }, [job], '2026-03-03T02:14:29Z'), '2026-03-03T10:15:00+08:00')
  assert.throws(() => nextRun({ ...job, cron_expression: 'invalid' }, [job], now))
})
