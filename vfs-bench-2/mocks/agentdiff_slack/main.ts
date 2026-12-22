/**
 * Serve the agentdiff_slack fake: `tsx mocks/agentdiff_slack/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { slackFake } from './fake.ts'

await serve(slackFake)
