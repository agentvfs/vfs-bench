/**
 * Claw-Eval's graders in the native verifier (`workspace/verify.ts`): each
 * task's own grader, ported (`grade.ts`), over the trial's frozen inputs,
 * which `verifier.py` stages:
 * - `/input/state.json`: the task, each service's audit, the gws fake's
 *   tables and the run's clock;
 * - `/input/trajectory.json`, `/input/dispatches.jsonl`: the agent's
 *   trajectory and its tool CLIs' calls, when it made them;
 * - `/input/gws_seed.json`: a gws task's gmail and calendar fixtures;
 * - `/input/history.json`: the shell commands the agent ran, with their
 *   results, for a task that lists upstream's shell tool.
 */
import type { Context as CommandContext } from '@struktoai/mirage-core/commands/config'
import { Context, GradeError, type Grade, type InputSpec } from '../../../workspace/grader.ts'
import { grade, JUDGE_MODEL } from './grade.ts'
import { review } from './review.ts'
import { judgeTransport } from './judge.ts'
import type { Recording } from './judge-client.ts'
import { TASKS } from './port/registry.ts'
import * as $ from './py.ts'

/** The tasks graded here: all 127. */
export const GRADERS: Readonly<Record<string, unknown>> = Object.freeze({ ...TASKS })

export async function evaluate(input: InputSpec, command: CommandContext): Promise<Grade> {
  if (!Object.hasOwn(GRADERS, input.task)) throw new Error(`No Mirage grader for ${input.task}`)
  const context = await Context.open(input, command)
  const file = (path: string) => (context.exists(path) ? context.text(path) : null)
  const state = $.json.loads(context.text('/input/state.json'))
  if ($.gi(state, 'task') !== input.task) throw new Error('Claw-Eval task/input identity mismatch')
  const env = input.env ?? {}
  const model = env.JUDGE_MODEL || JUDGE_MODEL
  const files = Object.fromEntries(input.files.map((path) => [path, context.text(path)]))
  // What the grade read and the judge's replies, to grade it again
  // (tests/audit.py --job), kept when the grade fails too.
  const tape: Recording[] = []
  const saved = () => ({
    'judge-recording.json': tape,
    'claweval-inputs.json': { task: input.task, model, files },
  })
  let result
  try {
    result = await grade(
      {
        task: input.task,
        model,
        audit: $.json.dumps($.gi(state, 'audit')),
        run: {
          trajectory: file('/input/trajectory.json'),
          dispatches: file('/input/dispatches.jsonl'),
          seed: file('/input/gws_seed.json'),
          history: file('/input/history.json'),
          gws: $.gi(state, 'gws'),
          epoch: $.gi(state, 'epoch'),
        },
      },
      judgeTransport(env),
      command.signal,
      true,
      tape
    )
  } catch (error) {
    throw new GradeError(error, saved())
  }
  return review(context, {
    score: result.score,
    checks: result.rewards,
    rewards: result.rewards,
    artifacts: { 'reward_details.json': result.details, ...saved() },
  })
}
