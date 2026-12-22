/**
 * The agentdiff_box fake: Agent-Diff's Box replica on Mirage's integ kit. A
 * run is an environment of upstream's: its tables seeded from the task's
 * template (the fixture), snapshotted as a run starts, and acting as the
 * template's user.
 */
import type { Dmmf, Fake } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { snapshot } from '../agentdiff/store.ts'
import { Prisma } from './client/index.js'
import { BoxClient, SCHEMA, config } from './config.ts'
import { boxRoutes } from './routes.ts'

export const boxFake: Fake<BoxClient> = {
  config,
  client: BoxClient,
  dmmf: Prisma.dmmf as unknown as Dmmf,
  routes: boxRoutes,
  afterSeed: async (db) => snapshot(db.file, SCHEMA),
}
