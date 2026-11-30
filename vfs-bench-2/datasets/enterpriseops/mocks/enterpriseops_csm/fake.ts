/**
 * The CSM fake: EnterpriseOps-Gym's `sn-csm-server` on Mirage's integ kit
 * (mocks/enterpriseops/fake.ts). Its tables are upstream's
 * `sql/csm_schema_sqlite.sql` (`schema.sql`, as the image ships it).
 */
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Dmmf, Fake } from '../../../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { serverFake } from '../enterpriseops/fake.ts'
import { Prisma } from './client/index.js'
import { CsmClient, config } from './config.ts'
import { csm } from './spec.ts'

export { tools } from './spec.ts'

export const fake: Fake<CsmClient> = serverFake(
  { ...csm, schema: join(dirname(fileURLToPath(import.meta.url)), 'schema.sql') },
  config,
  CsmClient,
  Prisma.dmmf as unknown as Dmmf,
)
