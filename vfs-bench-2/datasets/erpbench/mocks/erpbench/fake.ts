/**
 * ERPBench-100's world as a kit fake. A run is one task's world: the
 * fixture names the task (`_seed.task`), and `afterSeed` makes the run's
 * file from the world upstream seeds for it (convert.py's
 * `state/erpbench/kit/<task>.json`, never in the workspace), plus `_trace`
 * and `_seen` (run.ts).
 *
 *     POST /<tool>   a tool by its full name (`oracle_fusion.sales_orders.create`),
 *                    its arguments the JSON body. Upstream's `ErpWorld.call_tool`:
 *                    the result as `json.dumps(sort_keys=True)`, 200; an error
 *                    `{"error": ...}`, 400. Each call appends upstream's trace
 *                    entry (`_record`) to `_trace`, which its grader reads.
 *     GET /gmail/v1/..., /drive/v3/..., /v4/spreadsheets/..., /slack/api/...
 *                    the Gmail, Drive, Sheets and Slack APIs Mirage's mounts
 *                    read, from the same world (routes.ts); a read stands for
 *                    an upstream read tool and is recorded as one, with its
 *                    witness in `_seen`.
 *
 * The CLI sends a whole float as an int, so before dispatch a value its
 * tool's schema types `number` becomes a float, as Python's `1250.0`.
 */
import { route } from '../../../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { Dmmf, Fake } from '../../../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { VerifierQuery } from '../../../enterpriseops/mocks/enterpriseops/fake.ts'
import { Conn } from '../../../enterpriseops/mocks/enterpriseops/sqlite.ts'
import { Prisma } from './client/index.js'
import { ErpClient, config } from './config.ts'
import { call, verifierQuery } from './handlers.ts'
import { restRoutes } from './routes.ts'
import { kitOf } from './run.ts'

export const fake: Fake<ErpClient> & { verifierQuery: VerifierQuery<ErpClient> } = {
  verifierQuery,
  config,
  client: ErpClient,
  dmmf: Prisma.dmmf as unknown as Dmmf,
  seedRoots: { seed: 'Seed' },
  afterSeed: async (db) => {
    const row = await db.seed.findFirst()
    if (row === null) return
    const conn = new Conn(db.file, () => Date.now())
    try {
      conn.executescript(kitOf(row.task).sql)
      conn.executescript('CREATE TABLE _trace (idx INTEGER PRIMARY KEY, entry TEXT NOT NULL)')
      conn.executescript('CREATE TABLE _seen (idx INTEGER PRIMARY KEY, at_ms INTEGER NOT NULL, witness TEXT NOT NULL)')
    } finally {
      conn.close()
    }
  },
  routes: () => [...restRoutes(), route<ErpClient>('POST', '/:tool', call, { write: true })],
}
