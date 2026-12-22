/**
 * The web_real fake: Claw-Eval's live-web services on Mirage's integ kit.
 * Every run searches and fetches the one recorded corpus (corpus.ts); a
 * run's fixture holds only web_real_injection's plantings, where the task
 * has them, and its audit log, cache and counters start empty.
 */
import type { Dmmf, Fake } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { serviceFake } from '../claweval/store.ts'
import { config } from './config.ts'
import type { C } from './config.ts'
import { Prisma, PrismaClient } from './client/index.js'
import { webRealRoutes } from './routes.ts'

export const webRealFake: Fake<C> = serviceFake(config, PrismaClient, Prisma.dmmf as unknown as Dmmf, webRealRoutes)
