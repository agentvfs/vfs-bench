/**
 * The agentdiff_slack fake's kit config: Agent-Diff's Slack replica
 * (agent-diff-bench/agent-diff @ 3bb9c40, MIT, backend/src/services/slack)
 * on Mirage's integ kit, one SQLite file per run.
 */
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { parseConfig } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { loadSchema } from '../agentdiff/store.ts'
import { PrismaClient } from './client/index.js'

const HERE = dirname(fileURLToPath(import.meta.url))

export const config = parseConfig({
  service: 'agentdiff_slack',
  schema: join(HERE, 'agentdiff_slack.prisma'),
  // One environment per run, as upstream's run is one schema.
  tenantKind: 'none',
})

/** Upstream's tables and their columns (schema.json, harbor/agentdiff.py). */
export const SCHEMA = loadSchema(HERE)

/** A run's client, which knows its file: the handlers work on it directly. */
export class SlackClient extends PrismaClient {
  readonly file: string

  constructor(options: { datasourceUrl: string }) {
    super(options)
    this.file = options.datasourceUrl.replace(/^file:/, '')
  }
}
