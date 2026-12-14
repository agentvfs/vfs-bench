/**
 * Serve the CryptoServer fake: `tsx mocks/complexmcp_crypto/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { fake } from './fake.ts'

await serve(fake)
