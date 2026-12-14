/**
 * Serve the smarthome fake: `tsx mocks/smarthome/main.ts --port 0 --fixture-root <dir>
 * --fixture <name>`, announcing `SMARTHOME_URL=<url>` once it listens.
 */
import { serve } from '#mock-kit'
import { smarthomeFake } from './fake.ts'

await serve(smarthomeFake)
