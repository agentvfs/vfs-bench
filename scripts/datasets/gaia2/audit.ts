import { readdirSync, readFileSync } from 'node:fs'
import { verifyGaia2 } from '../../../vfs-bench-2/datasets/gaia2/graders/verify.ts'

const root = new URL('../../../vfs-bench-2/', import.meta.url)
const directory = new URL('state/gaia2/scenarios/search/', root)
const files = readdirSync(directory)
const manifest = JSON.parse(readFileSync(new URL('datasets/gaia2/graders/manifest.json', root), 'utf8'))

type Event = {
  event_type: string
  action: { function: string; args: { name: string; value: unknown }[] }
}

function scenario(id: string) {
  const prefix = id.slice('search-'.length) + '_'
  const matches = files.filter(name => name.startsWith(prefix) && name.endsWith('.json'))
  if (matches.length !== 1) throw new Error(`${id} needs one raw GAIA2 scenario. Found ${matches.length}.`)
  const bytes = readFileSync(new URL(matches[0]!, directory))
  const { events }: { events: Event[] } = JSON.parse(bytes.toString('utf8'))
  const replies = events.filter(e => e.event_type === 'AGENT' && e.action.function === 'send_message_to_user')
  const answer = replies[0]?.action.args.find(arg => arg.name === 'content')?.value
  if (replies.length !== 1 || typeof answer !== 'string' || !answer.trim())
    throw new Error(`${id} needs one nonempty reference reply`)
  return { encoded: bytes.toString('base64'), answer }
}

async function audit(id: string) {
  const { encoded, answer } = scenario(id)
  const cases: [description: string, expected: number, reply?: string][] = [
    ['Reference reply', 1, answer],
    ['Missing reply', 0],
  ]
  const changed = answer.replace(/(\d)\.(\d)/, '$1$2')
  if (changed !== answer) {
    cases.push(['Removed decimal point', 0, changed])
    cases.push(['Equivalent trailing zero', 1, answer.replace(/\d+\.\d+/, value => value + '0')])
  }
  if (/^\d+%$/.test(answer)) cases.push(['Percent changed to dollars', 0, '$' + answer.slice(0, -1)])
  if (/^\d+\/\d+$/.test(answer)) cases.push(['Dropped fraction slash', 0, answer.replace('/', '')])
  if (/^\$\d+$/.test(answer)) cases.push(['Dollars changed to percent', 0, answer.slice(1) + '%'])

  const controls = []
  for (const [description, expected, reply] of cases) {
    const steps = reply === undefined ? [] : [{ source: 'agent', message: reply }]
    const state = JSON.stringify({ states: {}, trajectory: { steps } })
    // verifyGaia2 checks the raw scenario digest. An empty replay fails on
    // any attempt to request a model judgment.
    const result = await verifyGaia2({
      task: id, timeoutSeconds: 20, env: {}, judgeReplay: [],
      files: {
        '/input/scenario.json': encoded,
        '/input/state.json': Buffer.from(state).toString('base64'),
      },
    })
    const upstream = result.artifacts['reward_details.json'].upstream_reward
    if (result.score !== expected) throw new Error(`${id}: ${description} scored ${result.score}, expected ${expected}`)
    controls.push({ description, expected, upstream, score: result.score })
  }
  console.log(JSON.stringify({ id, controls }))
}

for (const id of Object.keys(manifest.tasks)) {
  if (id.startsWith('search-')) await audit(id)
}
