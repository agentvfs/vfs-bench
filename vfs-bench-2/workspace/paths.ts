/** Where things live, from the repo root. */
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
export const MIRAGE = join(ROOT, 'submodule', 'mirage')
/** Downloaded datasets, generated fixtures and per-run state; gitignored. */
export const STATE = join(ROOT, 'state')
// Prisma-backed mock servers have a separate, stable storage format.
export const INTEG = join(STATE, 'mock-kit', 'integ')
