/**
 * Serve the CRM fake: `tsx mocks/claweval_crm/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { crmFake } from './fake.ts'

await serve(crmFake)
