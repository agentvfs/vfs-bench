import type { Context as CommandContext } from '@struktoai/mirage-core/commands/config'
import { Context, GradeError, type Grade, type InputSpec } from '../../../workspace/grader.ts'
import { Judge } from './judge.ts'
import MANIFEST from './manifest.json' with { type: 'json' }

/** Tasks graded by this dataset, each in `<task>/grader.ts`. */
export const GRADERS: Readonly<Record<string, unknown>> = Object.freeze({ ...MANIFEST })

type Module = { grader: (c: Context, judge: Judge) => Grade | Promise<Grade> }

export async function evaluate(input: InputSpec, command: CommandContext): Promise<Grade> {
  if (!Object.hasOwn(GRADERS, input.task)) throw new Error(`No Mirage grader for ${input.task}`)
  const { grader } = (await import(`../${input.task}/grader.ts`)) as Module
  const context = await Context.open(input, command)
  const judge = new Judge(input.env ?? {}, command.signal)
  // The judge's replies, to read or regrade, kept when the grade fails too.
  const saved = () => ({ 'judge-recording.json': { model: judge.model, tape: judge.tape } })
  let grade: Grade
  try {
    grade = await grader(context, judge)
  } catch (error) {
    throw new GradeError(error, saved())
  }
  return { ...grade, artifacts: { ...grade.artifacts, ...saved() } }
}
