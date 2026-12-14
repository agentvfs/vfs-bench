/**
 * Serve the AutomationBench fake: `tsx mocks/automationbench/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { automationbenchFake } from './fake.ts'

await serve(automationbenchFake)
