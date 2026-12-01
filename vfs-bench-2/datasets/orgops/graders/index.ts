import type { Context as CommandContext } from '@struktoai/mirage-core/commands/config'
import { Context, type Grade, type InputSpec } from '../../../workspace/grader.ts'
import MANIFEST from './manifest.json' with { type: 'json' }

/** Tasks graded by this dataset, each in `<task>/grader.ts`. */
export const GRADERS: Readonly<Record<string, unknown>> = Object.freeze({ ...MANIFEST })

type Module = { grader: (c: Context) => Grade | Promise<Grade> }

export async function evaluate(input: InputSpec, command: CommandContext): Promise<Grade> {
  if (!Object.hasOwn(GRADERS, input.task)) throw new Error(`No Mirage grader for ${input.task}`)
  const { grader } = (await import(`../${input.task}/grader.ts`)) as Module
  const context = await Context.open(input, command)
  return grader(context)
}
