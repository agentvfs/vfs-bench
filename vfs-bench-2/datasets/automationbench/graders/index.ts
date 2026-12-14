import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Context } from '@struktoai/mirage-core/commands/config'
import { Context as GraderContext, type Grade, type InputSpec } from '../../../workspace/grader.ts'
import { run } from './worker.ts'

export const GRADERS = JSON.parse(readFileSync(new URL('manifest.json', import.meta.url), 'utf8')).tasks

export async function evaluate(input: InputSpec, command: Context): Promise<Grade> {
  if (input.files.length !== 2 || Object.keys(input.states).length)
    throw new Error('Invalid frozen AutomationBench inputs')
  const context = await GraderContext.open(input, command)
  const source = context.bytes('/input/task.json')
  if (createHash('sha256').update(source).digest('hex') !== GRADERS[input.task].files['task.json'])
    throw new Error('AutomationBench task changed after staging')
  const snapshot = context.json('/input/state.json')
  const timeout = AbortSignal.timeout(Math.ceil(input.timeoutSeconds * 1000))
  const signal = command.signal ? AbortSignal.any([command.signal, timeout]) : timeout
  const details = await run({ op: 'grade', task: input.task, snapshot, source: Buffer.from(source).toString('base64') }, signal)
  const score = details.partial_credit
  if (!Number.isFinite(score) || score < 0 || score > 1 ||
      details.task_completed_correctly !== Number(score === 1) || !Array.isArray(details.assertions))
    throw new Error('Invalid AutomationBench reward')
  return {
    score,
    rewards: { reward: score },
    checks: { partial_credit: score, task_completed_correctly: details.task_completed_correctly },
    artifacts: { 'reward_details.json': details },
  }
}
