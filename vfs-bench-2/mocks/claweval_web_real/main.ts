/**
 * Serve the web_real fake: `tsx mocks/claweval_web_real/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { webRealFake } from './fake.ts'

await serve(webRealFake)
