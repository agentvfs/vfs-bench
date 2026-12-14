import type { Grade, Row } from '../../../workspace/grader.ts'
import outcomes from './outcomes.json' with { type: 'json' }

type Check = {
  name: string
  query: string
  patterns?: string[]
  deliveries?: (string | number)[][]
}

export function outcomesFor(task: string): Check[] {
  return (outcomes as Record<string, Check[]>)[task] ?? []
}

function satisfied(check: Check, rows: Row[]): boolean {
  if (rows.some((row) => Object.hasOwn(row, '__error__'))) {
    throw new Error(`Failed to read CSM evidence for ${check.name}`)
  }
  // The 18 pinned CSM seeds end at notification 733. Compare fresh
  // deliveries as tuples so two messages cannot satisfy one requirement.
  if (check.deliveries) {
    const sent = new Set(rows.map(({ case_id, email, type }) => JSON.stringify([case_id, email, type])))
    return sent.size === check.deliveries.length && check.deliveries.every((target) => sent.has(JSON.stringify(target)))
  }
  if (rows.length !== 1 || Object.keys(rows[0]!).length !== 1) return false
  const [value] = Object.values(rows[0]!)
  if (check.patterns) {
    return typeof value === 'string' && check.patterns.every((pattern) => new RegExp(pattern, 'i').test(value))
  }
  return value === 1
}

export function review(task: string, original: Grade, read: (index: number) => Row[]): Grade {
  const extra = outcomesFor(task)
  if (!extra.length) return original
  const checks = { ...original.checks }
  const { verifiers, verifiers_passed } = original.rewards!
  let passed = verifiers_passed
  extra.forEach((check, index) => {
    const ok = satisfied(check, read(index))
    checks[`${verifiers + index}:${check.name}`] = ok
    passed += Number(ok)
  })
  const total = verifiers + extra.length
  const score = Number(passed === total)
  return {
    score,
    checks,
    rewards: { reward: score, verifiers: total, verifiers_passed: passed, upstream_score: original.score },
  }
}
