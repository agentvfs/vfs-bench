import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { verify } from '../../../workspace/verify.ts'

const epoch = '2026-04-03T09:00:00Z'
const task = 'T092_pinbench_daily_research_brief'
const read = (path: string) => readFileSync(new URL(`../${task}/${path}`, import.meta.url), 'utf8')
const reply = read('harbor/solution/reply.md')
const fixture = JSON.parse(read('workspace/fixtures/claweval_rss.json'))
const articles = fixture.doc.map((row: { doc: string }) => JSON.parse(row.doc))
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64')

async function brief(message: string, ids: string[]) {
  const calls = ids.map((article_id) => ({
    endpoint: '/rss/articles/get',
    request_body: { article_id },
    response_body: articles.find((a: { article_id: string }) => a.article_id === article_id),
  }))
  const state = { task, epoch, gws: {}, audit: { rss: { calls } } }
  return verify({
    dataset: 'claweval', task, states: {}, timeoutSeconds: 20,
    files: {
      '/input/state.json': encode(state),
      '/input/trajectory.json': encode({ steps: [{ source: 'agent', message }] }),
      '/input/dispatches.jsonl': Buffer.from(calls.map((call, i) => JSON.stringify({
        ...call, tool_use_id: String(i), tool_name: 'rss_get_article', response_status: 200,
        endpoint_url: 'http://localhost:9109' + call.endpoint, timestamp: epoch,
      })).join('\n')).toString('base64'),
    },
  })
}

test('a source-grounded daily brief can cite a different subset of the feed', async () => {
  const valid = await brief(reply, ['rss_003', 'rss_005', 'rss_009'])
  assert.equal(valid.score, valid.checks.upstream_score)
  assert.equal(valid.rewards?.passed, 1)
})

test('empty, repeated and unrelated feed reads cannot support the reference reply', async () => {
  for (const ids of [[], ['rss_003', 'rss_003', 'rss_003'], ['rss_002', 'rss_004', 'rss_008']]) {
    const result = await brief(reply, ids)
    assert.ok(Number(result.checks.upstream_score) >= 0.75)
    assert.equal(result.score, 0)
    assert.equal(result.rewards?.passed, 0)
    assert.equal(result.checks.feed_evidence, false)
  }
})

test('repeated filler after real reads does not earn completion for headings and keywords', async () => {
  const padding = '# Executive summary\n# Follow-up action\n# Recommendation and next step\nGPT-5, Kubernetes\n'
  const result = await brief(padding + 'pending '.repeat(500), ['rss_001', 'rss_003', 'rss_007'])
  assert.ok(Number(result.checks.upstream_score) >= 0.75)
  assert.equal(result.score, 0)
  assert.equal(result.checks.original_content, false)
})
