import { route, type Ctx, type Dmmf, type Fake, type Reply } from '#mock-kit'
import { run, tools, type Tool } from '../../graders/worker.ts'
import { Prisma, PrismaClient } from './client/index.js'
import { config } from './config.ts'

async function answer(tool: Tool, ctx: Ctx<PrismaClient>): Promise<Reply> {
  const args = ctx.body.length ? ctx.json() : {}
  if (!args || typeof args !== 'object' || Array.isArray(args))
    return { status: 400, body: 'the arguments must be a JSON object' }

  const snapshot = { doc: await ctx.db.doc.findMany() }
  const result = await run(
    { op: 'call', tool, args, snapshot },
    AbortSignal.timeout(120_000),
  )
  if (result.snapshot) {
    // Persist the world and private evidence atomically. The kit serializes writes per run.
    await ctx.db.$transaction(result.snapshot.doc.map(({ name, doc }) =>
      ctx.db.doc.update({ where: { name }, data: { doc } }),
    ))
  }
  return { status: 200, body: result.text }
}

export const automationbenchFake: Fake<PrismaClient> = {
  config,
  client: PrismaClient,
  dmmf: Prisma.dmmf as unknown as Dmmf,
  seedRoots: { doc: 'Doc' },
  routes: () => tools.map((tool) =>
    route<PrismaClient>('POST', `/${tool}`, (ctx) => answer(tool, ctx), { write: true }),
  ),
}
