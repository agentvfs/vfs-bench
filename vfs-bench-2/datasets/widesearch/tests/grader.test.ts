/**
 * WideSearch-Verified's gold pins: graders/index.ts refuses to grade a task
 * whose gold (convert.py's graders/verified/data, not committed) is missing or differs
 * from the sha256 manifest.json pins, as a failed grade, never a reward.
 */
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { GradeError } from '../../../workspace/grader.ts'
import { checkGold, GRADERS, VERIFIED_DATA } from '../graders/index.ts'

const TASKS = Object.keys(GRADERS)
const skip = !existsSync(VERIFIED_DATA) && 'run datasets/widesearch/download.py first'

test('the manifest pins each of the 84 tasks', () => {
  assert.equal(TASKS.length, 84)
  for (const task of TASKS) {
    assert.match(task, /^ws_verified_\d{3}$/)
    assert.deepEqual(GRADERS[task].inputs, ['/workspace/output.md'])
    assert.match(GRADERS[task].gold_sha256, /^[0-9a-f]{64}$/)
    assert.match(GRADERS[task].task_sha256, /^[0-9a-f]{64}$/)
  }
})

test('the gold convert.py wrote matches its pins', { skip }, () => {
  for (const task of TASKS) checkGold(task)
})

test('missing or changed gold fails the grade', { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'widesearch-gold-'))
  try {
    cpSync(VERIFIED_DATA, dir, { recursive: true })
    const task = 'ws_verified_040'
    checkGold(task, dir)
    const gold = join(dir, 'widesearch_gold', `${task}.csv`)
    const tasks = join(dir, 'widesearch.jsonl')
    const csv = readFileSync(gold)
    const jsonl = readFileSync(tasks, 'utf8')
    const refused = (pattern: RegExp) =>
      assert.throws(
        () => checkGold(task, dir),
        (e: unknown) => e instanceof GradeError && pattern.test(e.message)
      )

    rmSync(gold)
    refused(/is missing/)
    writeFileSync(gold, Buffer.concat([csv, Buffer.from('2023,No.11,X,1,Y,Z,W\n')]))
    refused(/differs from its pinned sha256/)
    writeFileSync(gold, csv)

    const line = jsonl.split('\n').find((l) => l.includes(`"${task}"`))!
    const loosened = line.replace('0.02', '0.5') // the downloads column's tolerance
    assert.notEqual(loosened, line)
    writeFileSync(tasks, jsonl.replace(line, loosened))
    refused(/task line differs/)
    writeFileSync(tasks, jsonl.replace(line + '\n', ''))
    refused(/has no line/)
    writeFileSync(tasks, jsonl)
    checkGold(task, dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('an unknown task has no gold', () => {
  assert.throws(() => checkGold('ws_en_040'), /No Mirage grader/)
})
