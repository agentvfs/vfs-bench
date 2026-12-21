/**
 * `pnpm test`: a task's `internet` hosts and `secrets`, as mirage.ts plans them.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import * as mirage from './mirage.ts'

/** A task's `workspace/` holding the given workspace.yaml. */
function workspaceDir(yaml: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'vfsbench-mirage-'))
  writeFileSync(join(dir, 'workspace.yaml'), yaml)
  return dir
}

test("a task's internet hosts are planned and its secrets kept for the environment", () => {
  const dir = workspaceDir(
    [
      'fakes: {}',
      'internet: [https://api.tavily.com]',
      'secrets: [TAVILY_API_KEY]',
      'workspace:',
      "  clis: {tvly: {cli: tvly, config: {api_key: '${TAVILY_API_KEY}', home: '${RUN_DIR}'}}}",
      '',
    ].join('\n'),
  )
  try {
    const plan = mirage.plan(dir, '/run', {})
    assert.deepEqual(plan.internet, ['https://api.tavily.com'])
    assert.deepEqual(plan.secrets, ['TAVILY_API_KEY'])
    assert.deepEqual(plan.workspace, { clis: { tvly: { cli: 'tvly', config: { api_key: '${TAVILY_API_KEY}', home: '/run' } } } })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a name that is no secret still fails, and an internet host must be https', () => {
  const unnamed = workspaceDir("fakes: {}\nworkspace: {clis: {tvly: {cli: tvly, config: {api_key: '${TAVILY_API_KEY}'}}}}\n")
  const plain = workspaceDir('fakes: {}\ninternet: [http://api.tavily.com]\n')
  try {
    assert.throws(() => mirage.plan(unnamed, '/run', {}), /names \$\{TAVILY_API_KEY\}/)
    assert.throws(() => mirage.plan(plain, '/run', {}), /is not https/)
  } finally {
    rmSync(unnamed, { recursive: true, force: true })
    rmSync(plain, { recursive: true, force: true })
  }
})
