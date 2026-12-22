/**
 * The agentdiff_slack fake: Agent-Diff's Slack replica on Mirage's integ
 * kit. A run is an environment of upstream's: its tables seeded from the
 * task's template (the fixture), snapshotted as a run starts, and acting as
 * the template's user.
 */
import type { Dmmf, Fake } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { snapshot } from '../agentdiff/store.ts'
import { Prisma } from './client/index.js'
import { SCHEMA, SlackClient, config } from './config.ts'
import { slackRoutes } from './routes.ts'

export const slackFake: Fake<SlackClient> = {
  config,
  client: SlackClient,
  dmmf: Prisma.dmmf as unknown as Dmmf,
  routes: slackRoutes,
  afterSeed: async (db) => snapshot(db.file, SCHEMA),
}
