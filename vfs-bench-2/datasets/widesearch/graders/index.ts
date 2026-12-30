import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context as CommandContext } from '@struktoai/mirage-core/commands/config'
import { Context, type Grade, GradeError, type InputSpec } from '../../../workspace/grader.ts'
import { STATE } from '../../../workspace/paths.ts'
import MANIFEST from './manifest.json' with { type: 'json' }
import UPSTREAM from './upstream.json' with { type: 'json' }

/** The tasks graded here, each by upstream's own evaluator: the result
 * file, and the sha256 of the gold table and `widesearch.jsonl` line
 * convert.py wrote for it. */
export const GRADERS: Readonly<Record<string, { inputs: string[]; gold_sha256: string; task_sha256: string }>> =
  Object.freeze({ ...MANIFEST })

const ROOT = join(STATE, 'widesearch')
const CHECKOUT = join(ROOT, 'upstream')
// The gold the tasks are graded on, which convert.py writes (not committed).
export const VERIFIED_DATA = join(import.meta.dirname, 'verified', 'data')
// grade.py: upstream's evaluate_single_query, its judge client pointed at JUDGE_API_BASE.
const GRADE = join(import.meta.dirname, 'python', 'grade.py')
// grade.py's exit code when a judge call failed or its reply did not parse,
// or upstream's evaluator raised for a reason not the answer's.
const FAILED = 3

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')

/**
 * Refuse to grade a task whose gold is missing or differs from what
 * convert.py pinned in manifest.json: a stale or edited gold file would
 * grade every answer wrongly, which is no fault of the agent's.
 */
export function checkGold(task: string, dir: string = VERIFIED_DATA): void {
  const pins = GRADERS[task]
  if (pins === undefined) throw new Error(`No Mirage grader for ${task}`)
  const fail = (why: string) =>
    new GradeError(new Error(`widesearch gold for ${task} ${why}; run datasets/widesearch/convert.py`), {})
  const gold = join(dir, 'widesearch_gold', `${task}.csv`)
  const tasks = join(dir, 'widesearch.jsonl')
  if (!existsSync(gold) || !existsSync(tasks)) throw fail(`is missing from ${dir}`)
  if (sha256(readFileSync(gold)) !== pins.gold_sha256) throw fail('differs from its pinned sha256')
  // grade.py reads the first line with this instance_id.
  const line = readFileSync(tasks, 'utf8')
    .split('\n')
    .find((l) => l.trim() !== '' && (JSON.parse(l) as { instance_id?: string }).instance_id === task)
  if (line === undefined) throw fail(`has no line in ${tasks}`)
  if (sha256(line) !== pins.task_sha256) throw fail('task line differs from its pinned sha256')
}

/** A JSON file the grade wrote, or undefined where it wrote none. */
function json(path: string): unknown {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined
}

/** A checkout's commit, refusing one with local changes. */
function checkedOut(dir: string): string {
  const git = (...args: string[]) => {
    const out = spawnSync('git', args, { cwd: dir, encoding: 'utf8' })
    if (out.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${dir}: ${out.stderr}`)
    return out.stdout.trim()
  }
  if (git('status', '--porcelain') !== '') throw new Error(`${dir} has local changes; run download.py`)
  return git('rev-parse', 'HEAD')
}

/**
 * Run grade.py to its end, in a process group of its own, which a canceled
 * or timed-out grade kills whole, so no judge call outlives it; its exit
 * code and the tail of its output.
 */
function run(args: string[], env: Record<string, string>, signal?: AbortSignal): Promise<{ code: number; tail: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(join(ROOT, 'venv', 'bin', 'python'), args, {
      cwd: CHECKOUT,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    })
    const kill = () => {
      if (child.pid !== undefined) process.kill(-child.pid, 'SIGKILL')
    }
    if (signal?.aborted) kill()
    signal?.addEventListener('abort', kill, { once: true })
    let tail = ''
    const keep = (data: Buffer) => {
      tail = (tail + data.toString('utf8')).slice(-4000)
    }
    child.stdout.on('data', keep)
    child.stderr.on('data', keep)
    child.on('error', reject)
    child.on('close', (code) => {
      signal?.removeEventListener('abort', kill)
      if (signal?.aborted) reject(signal.reason)
      else resolve({ code: code ?? 1, tail })
    })
  })
}

/**
 * Grade a task with upstream's evaluator: the agent's table (frozen from
 * `/workspace/output.md`) goes to a directory of its own, and grade.py
 * grades it against the gold table convert.py wrote (`graders/verified/data`,
 * checked against its pins), from the pinned checkout download.py made, in
 * the venv it installed. The LLM judge reaches JUDGE_API_BASE from this
 * host, with the key task.toml's `[verifier.env]` passes. A missing table
 * scores 0 with no judge call; a failed judge call, or gold that is missing
 * or differs from its pin, fails the grade.
 */
export async function evaluate(input: InputSpec, command: CommandContext): Promise<Grade> {
  const task = GRADERS[input.task]
  if (task === undefined) throw new Error(`No Mirage grader for ${input.task}`)
  const head = checkedOut(CHECKOUT)
  if (head !== UPSTREAM.commit) throw new Error(`${CHECKOUT} is at ${head}, not ${UPSTREAM.commit}; run download.py`)
  checkGold(input.task)
  const context = await Context.open(input, command)
  const scratch = mkdtempSync(join(tmpdir(), 'widesearch-grade-'))
  try {
    const output = join(scratch, 'output.md')
    const logs = join(scratch, 'logs')
    mkdirSync(logs)
    const [path] = task.inputs
    if (context.exists(path)) writeFileSync(output, context.bytes(path))
    const env = {
      PATH: process.env.PATH ?? '/usr/bin:/bin',
      ...input.env,
      PYTHONPATH: CHECKOUT,
      PYTHONDONTWRITEBYTECODE: '1',
    }
    const { code, tail } = await run([GRADE, input.task, output, VERIFIED_DATA, logs], env, context.signal)
    const artifacts: Record<string, unknown> = {
      'result.json': json(join(logs, 'result.json')),
      'cells.csv': existsSync(join(logs, 'cells.csv')) ? readFileSync(join(logs, 'cells.csv'), 'utf8') : undefined,
      'grade-output.json': { exit: code, tail },
    }
    for (const name of Object.keys(artifacts)) if (artifacts[name] === undefined) delete artifacts[name]
    const rewards = json(join(logs, 'reward.json')) as Record<string, unknown> | undefined
    if (code === FAILED) throw new GradeError(new Error(`widesearch judge or evaluator failed:\n${tail}`), artifacts)
    if (code !== 0 || rewards === undefined) {
      throw new GradeError(new Error(`widesearch grader failed (exit ${code}):\n${tail}`), artifacts)
    }
    const score = rewards.reward
    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1) {
      throw new GradeError(new Error(`Invalid widesearch reward: ${JSON.stringify(score)}`), artifacts)
    }
    const numeric = Object.fromEntries(
      Object.entries(rewards).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1])),
    )
    return { score, rewards: numeric, checks: numeric, artifacts }
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}
