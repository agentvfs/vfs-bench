import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { verify } from '../../../workspace/verify.ts'
import { GRADERS } from '../graders/index.ts'
import { run, type Snapshot, type Tool } from '../graders/worker.ts'

const release = new URL('../../../../datasets/automationbench/', import.meta.url)
const task = 'finance-budget-reallocation'

function inputs(slug: string) {
  const manifest = JSON.parse(readFileSync(new URL(`tasks/${slug}/manifest.json`, release), 'utf8'))
  const assets = new Map<string, URL>()
  for (const asset of manifest.assets) assets.set(asset.target, new URL(asset.path, release))
  const source = readFileSync(assets.get('verifier/task.json')!).toString('base64')
  const snapshot: Snapshot = JSON.parse(readFileSync(assets.get('mock/fixture.json')!, 'utf8'))
  return { source, snapshot }
}

const { snapshot, source } = inputs(task)

function grade(state: Snapshot, slug = task, taskBytes = source) {
  return verify({
    dataset: 'automationbench',
    task: slug,
    files: {
      '/input/task.json': taskBytes,
      '/input/state.json': Buffer.from(JSON.stringify(state)).toString('base64'),
    },
    states: {},
    timeoutSeconds: 20,
  })
}

function call(tool: Tool, args = {}, signal = AbortSignal.timeout(20_000)) {
  return run({ op: 'call', tool, args, snapshot }, signal)
}

test('a cancelled request cannot supply the next worker reply', async () => {
  const controller = new AbortController()
  const cancelled = call('api_search', { query: 'slack' }, controller.signal)
  queueMicrotask(() => controller.abort())
  await assert.rejects(cancelled, { name: 'AbortError' })
  assert.equal((await call('base64_encode', { text: 'hello' })).text, 'aGVsbG8=')
})

test('the scenario clock and search catalog are available without writes', async () => {
  const time = await call('get_current_time')
  assert.equal(time.snapshot, null)
  assert.equal(JSON.parse(time.text).now, '2026-02-15T09:00:00Z')
  const search = await call('api_search', { query: 'slack post message', top_k: 1 })
  assert.equal(search.snapshot, null)
  const { results, count } = JSON.parse(search.text)
  assert.equal(count, 1)
  assert.ok(results[0].request)
  assert.match(results[0].url, /^https:\/\/slack\.com\/api\//)
})

test('a Slack write earns exactly one of eight checks, isolated from the original trial', async () => {
  const post = await call('api_fetch', {
    method: 'POST',
    url: 'https://slack.com/api/chat.postMessage',
    body: { channel: 'C_BUDGOV', text: 'Total booked $27,500' },
  })
  assert.equal(JSON.parse(post.text).ok, true)
  assert.ok(post.snapshot)
  const [changed, original] = await Promise.all([grade(post.snapshot), grade(snapshot)])
  assert.deepEqual(original.rewards, { reward: 0 })
  assert.deepEqual(changed.rewards, { reward: 1 / 8 })
  assert.equal(changed.checks.task_completed_correctly, 0)
  assert.ok(changed.artifacts?.['reward_details.json'])
})

test('Harbor uses audited credit and records both scores for a blind staffing decision', async () => {
  const slug = 'operations-time-off-request-conflicts'
  const input = inputs(slug)
  const post = await run({
    op: 'call', snapshot: input.snapshot, tool: 'api_fetch', args: {
      method: 'POST', url: 'https://slack.com/api/chat.postMessage',
      body: { channel: 'C_hrsched', text: 'No conflict' },
    },
  }, AbortSignal.timeout(15_000))
  assert.ok(post.snapshot)
  const result = await grade(post.snapshot, slug, input.source)
  assert.equal(result.score, 0)
  const details = result.artifacts?.['reward_details.json'] as { upstream: { partial_credit: number }; review_flags: string[] }
  assert.equal(details.upstream.partial_credit, 1)
  assert.ok(details.review_flags.includes('no_source_sheet_access'))
})

test('100 concurrent calls receive their own results and no other trial’s writes', async () => {
  await Promise.all(Array.from({ length: 100 }, async (_, index) => {
    const text = `Budget update ${index}`
    const post = await call('api_fetch', {
      method: 'POST',
      url: 'https://slack.com/api/chat.postMessage',
      body: { channel: 'C_BUDGOV', text },
    })
    assert.equal(JSON.parse(post.text).message.text, text)
    const world = post.snapshot?.doc.find((row) => row.name === 'world')
    assert.ok(world)
    assert.deepEqual(world.doc.match(/Budget update \d+/g), [text])
  }))
})

test('changed task bytes and mismatched worlds fail before emitting a grade', async () => {
  await assert.rejects(grade(snapshot, task, 'e30='), /task changed after staging/)
  const other = inputs('hr-goal-setting-cascade')
  await assert.rejects(grade(other.snapshot), /world does not match task/)
})

test('all 30 public releases start at zero reward', async () => {
  const tasks = Object.keys(GRADERS)
  assert.equal(tasks.length, 30)
  for (const slug of tasks) {
    const initial = inputs(slug)
    const result = await grade(initial.snapshot, slug, initial.source)
    assert.equal(result.score, 0, slug)
  }
})
