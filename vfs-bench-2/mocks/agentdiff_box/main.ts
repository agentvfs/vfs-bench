/**
 * Serve the agentdiff_box fake: `tsx mocks/agentdiff_box/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { boxFake } from './fake.ts'

await serve(boxFake)
