/**
 * Serve the rss fake: `tsx mocks/claweval_rss/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { rssFake } from './fake.ts'

await serve(rssFake)
