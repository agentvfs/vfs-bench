/**
 * Serve the knowledge base fake: `tsx mocks/claweval_kb/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { kbFake } from './fake.ts'

await serve(kbFake)
