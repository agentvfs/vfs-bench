import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { GradeError } from '../../../workspace/grader.ts'
import { verify } from '../../../workspace/verify.ts'

const task = 'easy-statisticians-2'
const rubrics = readFileSync(new URL(`../${task}/workspace/verifier/RUBRICS.json`, import.meta.url))
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAwMCAO+ip1sAAAAASUVORK5CYII='
const request = {
  dataset: 'jobbench', task, states: {}, timeoutSeconds: 20,
  env: { JUDGE_API_BASE: 'offline:stub', JUDGE_API_KEY: 'stub', JUDGE_MODEL: 'stub' },
  files: {
    '/tests/RUBRICS.json': rubrics.toString('base64'),
    '/workspace/output/memo.md': Buffer.from('local fixture').toString('base64'),
    '/workspace/output/chart.png': png,
  },
}

type Item = { index: number; passed: boolean; evidence: string }
type Reply = { criteria_results: Item[]; rubric_passed: boolean; overall_reasoning: string }

test('JobBench checks all indexed decisions and supplies the chart to visual criteria', async t => {
  let change = (_reply: Reply) => {}
  const visual: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'offline:stub/chat/completions')
    const content = JSON.parse(String(init.body)).messages[1].content
    const prompt = typeof content === 'string' ? content : content[0].text
    if (Array.isArray(content)) {
      assert.equal(content.at(-1).image_url.url, 'data:image/png;base64,' + png)
      visual.push(prompt.split('## Rubric Description\n')[1].split('\n')[0])
    }
    const count = Number(/criteria_results array must have exactly (\d+)/.exec(prompt)![1])
    const reply: Reply = {
      criteria_results: Array.from({ length: count }, (_, index) => ({ index, passed: true, evidence: String(index) })),
      rubric_passed: true, overall_reasoning: 'stub',
    }
    change(reply)
    return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] })
  })

  change = reply => { reply.criteria_results.reverse() }
  const valid = await verify(request)
  assert.equal(valid.score, 1)
  const source = JSON.parse(rubrics.toString()).rubrics
  assert.deepEqual(visual.sort(), [6, 7, 8].map(i => source[i].rubric).sort())
  const details = valid.artifacts?.['judge-details.json'] as { rubrics: { result: { criteria_results: Item[] } }[] }
  for (const rubric of details.rubrics) {
    rubric.result.criteria_results.forEach((entry, i) => assert.equal(entry.evidence, String(i)))
  }

  const invalid: ((reply: Reply) => void)[] = [
    reply => { reply.criteria_results[0].passed = false },
    reply => { reply.rubric_passed = false },
    reply => { reply.criteria_results.pop() },
    reply => { reply.criteria_results[0].index = 1 },
    reply => { reply.criteria_results[0].index = -1 },
    reply => { reply.criteria_results[0].index = reply.criteria_results.length },
  ]
  for (change of invalid) {
    await assert.rejects(verify(request), error => {
      assert.ok(error instanceof GradeError)
      assert.match(error.message, /inconsistent rubric verdict/)
      const logs = error.artifacts['judge.json'] as { raw_response: string }[]
      assert.equal(logs.length, source.length)
      assert.ok(logs[0].raw_response)
      return true
    })
  }
})
