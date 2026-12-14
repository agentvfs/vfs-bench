/**
 * Serve the notes fake: `tsx mocks/claweval_notes/main.ts --port 0
 * --fixture-root <dir> --fixture <name>`, announcing its URL once it listens.
 */
import { serve } from '#mock-kit'
import { notesFake } from './fake.ts'

await serve(notesFake)
