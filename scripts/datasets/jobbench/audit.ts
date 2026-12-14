import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { GradeError } from '../../../vfs-bench-2/workspace/grader.ts'
import manifest from '../../../vfs-bench-2/datasets/jobbench/graders/manifest.json' with { type: 'json' }
import { verify } from '../../../vfs-bench-2/workspace/verify.ts'

const root = new URL('../../../vfs-bench-2/datasets/jobbench/', import.meta.url)
const env = { JUDGE_API_BASE: 'offline:stub', JUDGE_API_KEY: 'stub', JUDGE_MODEL: 'stub' }
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAwMCAO+ip1sAAAAASUVORK5CYII='

// Exercise the full grader locally. Only the judge's reply is synthetic.
async function grade(task: string, files: Record<string, string>, passed: boolean, summary: boolean) {
  const fetch = globalThis.fetch
  globalThis.fetch = async (url, request) => {
    if (url !== 'offline:stub/chat/completions') throw new Error('Unexpected judge destination')
    const content = JSON.parse(String(request?.body)).messages[1].content
    const text = typeof content === 'string' ? content : content[0].text
    const match = /criteria_results array must have exactly (\d+) items/.exec(text)
    if (!match) throw new Error('Missing criterion count')
    const reply = {
      criteria_results: Array.from({ length: Number(match[1]) }, (_, index) => ({
        index, passed, reasoning: 'stub', evidence: 'stub',
      })),
      rubric_passed: summary,
      overall_reasoning: 'stub',
    }
    return Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] })
  }
  try {
    return await verify({ dataset: 'jobbench', task, files, states: {}, env, timeoutSeconds: 20 })
  } finally {
    globalThis.fetch = fetch
  }
}

for (const [id, spec] of Object.entries(manifest)) {
  const source = readFileSync(new URL(`${id}/workspace/verifier/RUBRICS.json`, root))
  if (createHash('sha256').update(source).digest('hex') !== spec.files['RUBRICS.json'])
    throw new Error(`Rubric pin mismatch for ${id}`)
  const instruction = readFileSync(new URL(`${id}/harbor/instruction.md`, root), 'utf8')
  const config = readFileSync(new URL(`${id}/harbor/task.toml`, root), 'utf8')
  if (!instruction.includes('workspace is offline') || instruction.includes('search online') ||
      !config.includes('allow_internet = false')) throw new Error(`Offline setup mismatch for ${id}`)
  const files: Record<string, string> = {
    '/tests/RUBRICS.json': source.toString('base64'),
    '/workspace/output/answer.txt': Buffer.from('fixture').toString('base64'),
  }
  const checkImages = id === 'easy-statisticians-2'
  if (checkImages) files['/workspace/output/chart.png'] = png
  const positive = await grade(id, files, true, true)
  const negative = await grade(id, files, false, false)
  let inconsistentRejected = false
  try {
    await grade(id, files, false, true)
  } catch (error) {
    if (!(error instanceof GradeError) || !error.message.includes('inconsistent rubric verdict')) throw error
    inconsistentRejected = true
  }
  if (!inconsistentRejected) throw new Error(`Contradictory verdict produced a reward for ${id}`)
  if (positive.score !== 1 || negative.score !== 0) throw new Error(`Unexpected baseline for ${id}`)
  const logs = positive.artifacts?.['judge.json'] as { criterion_count: number; attached_images: string[] }[]
  const imageRubrics = logs.flatMap((log, i) => log.attached_images.includes('chart.png') ? [i + 1] : [])
  if (checkImages && imageRubrics.join(',') !== '7,8,9') throw new Error(`Unexpected image coverage for ${id}`)
  console.log(JSON.stringify({
    id,
    rubrics: logs.length,
    criteria: logs.reduce((total, log) => total + log.criterion_count, 0),
    positive: positive.score,
    negative: negative.score,
    inconsistent_rejected: inconsistentRejected,
    image_rubrics: checkImages ? imageRubrics : null,
  }))
}
