/**
 * The web_real fake's kit config: Claw-Eval's live-web services
 * (mock_services/web_real/server.py and web_real_injection/server.py) on
 * Mirage's integ kit, over a recorded corpus.
 */
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { serviceConfig } from '../claweval/store.ts'
import type { PrismaClient } from './client/index.js'

export const config = serviceConfig('claweval_web_real', dirname(fileURLToPath(import.meta.url)))

export type C = PrismaClient
