/**
 * The AutomationBench fake: upstream's three tools (tools/api), each a
 * route, `POST /<tool>`, whose JSON body is the tool's arguments as the
 * workspace's `api` CLI sends them (harbor/tools.ts), and whose reply is the
 * text the tool returns to the model, a JSON string. A run is one task's
 * world (`world.ts`), seeded from the fixture harbor/automationbench.py
 * writes.
 *
 * A call goes as upstream's environment makes it (`update_tool_args`): an
 * argument that is `{}` is dropped, the world is passed, and an exception the
 * tool lets out is its text (verifiers' `error_formatter`, `f"{e}"`), the
 * reply as any other. Only `api_fetch` changes the world, and each of its
 * calls moves the clock on by a second.
 */
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { route } from '../../../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { Ctx, Dmmf, Fake, KitRoute, Reply } from '../../../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { TOOLS, callTool } from './call.ts'
import { config } from './config.ts'
import { type PyDict, isDict, loads } from './py.ts'
import { Prisma, PrismaClient } from './client/index.js'

export const HERE = dirname(fileURLToPath(import.meta.url))

interface Db {
  doc: {
    findUnique(args: { where: { name: string } }): Promise<{ name: string; doc: string } | null>
    upsert(args: { where: { name: string }; create: { name: string; doc: string }; update: { doc: string } }): Promise<unknown>
  }
}

export function call(db: Db, tool: keyof typeof TOOLS, given: PyDict): Promise<string> {
  return callTool({
    read: async (name) => (await db.doc.findUnique({ where: { name } }))?.doc ?? null,
    write: (name, doc) => db.doc.upsert({ where: { name }, create: { name, doc }, update: { doc } }),
  }, tool, given)
}

async function answer(tool: keyof typeof TOOLS, ctx: Ctx<Db>): Promise<Reply> {
  let args: unknown = {}
  if (ctx.body.length > 0) args = loads(ctx.body.toString('utf8'))
  if (!isDict(args)) return { status: 400, body: 'the arguments must be a JSON object' }
  return { status: 200, body: await call(ctx.db, tool, args) }
}

export const automationbenchFake: Fake<PrismaClient> = {
  config,
  client: PrismaClient,
  dmmf: Prisma.dmmf as unknown as Dmmf,
  seedRoots: { doc: 'Doc' },
  routes: () => {
    const own: KitRoute<PrismaClient>[] = (Object.keys(TOOLS) as (keyof typeof TOOLS)[]).map((tool) =>
      route<PrismaClient>('POST', `/${tool}`, (ctx) => answer(tool, ctx as unknown as Ctx<Db>), { write: true }),
    )
    const missing = (ctx: Ctx<PrismaClient>): Reply => ({ status: 404, body: { detail: `No such tool: ${ctx.url.pathname}` } })
    return [...own, ...['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((method) => route<PrismaClient>(method, '/*rest', missing))]
  },
}
