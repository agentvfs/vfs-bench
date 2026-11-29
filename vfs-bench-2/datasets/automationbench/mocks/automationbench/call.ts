import './apps.ts'
import { apiFetch } from './fetch.ts'
import { type PyDict, PyError, dumps, isDict, loads } from './py.ts'
import { apiSearch, base64Encode } from './search.ts'
import { type Meta, World, bind, sig } from './world.ts'

export interface Docs {
  read(name: string): Promise<string | null>
  write(name: string, doc: string): Promise<unknown>
}

export const TOOLS = {
  api_fetch: sig('automationbench.tools.api.fetch', 'api_fetch', ['world', 'method', 'url', ['params', null], ['body', null]], false),
  api_search: sig('automationbench.tools.api.search', 'api_search', ['query', ['top_k', 5]], false),
  base64_encode: sig('automationbench.tools.api.encode', 'base64_encode', ['text'], false),
}

async function load(docs: Docs): Promise<World> {
  const world = await docs.read('world')
  const meta = await docs.read('meta')
  if (world === null || meta === null) throw new Error('the run has no world: its fixture names none')
  return new World(loads(world) as PyDict, JSON.parse(meta) as Meta)
}

async function save(docs: Docs, world: World): Promise<void> {
  const doc = dumps(world.data)
  await docs.write('world', doc)
  const meta = JSON.stringify(world.meta())
  await docs.write('meta', meta)
}

/** One tool call, as upstream's environment makes it: the tool's text. */
export async function callTool(docs: Docs, tool: keyof typeof TOOLS, given: PyDict): Promise<string> {
  const args = Object.fromEntries(Object.entries(given).filter(([, v]) => !(isDict(v) && Object.keys(v).length === 0)))
  try {
    if (tool === 'api_search') {
      const a = bind(TOOLS.api_search, [], args)
      return apiSearch(a.query, a.top_k)
    }
    if (tool === 'base64_encode') return base64Encode(bind(TOOLS.base64_encode, [], args).text)
    const world = await load(docs)
    world.calls += 1
    try {
      const a = bind(TOOLS.api_fetch, [], { ...args, world: null })
      return apiFetch(world, a.method as string, a.url as string, a.params, a.body)
    } finally {
      await save(docs, world)
    }
  } catch (error) {
    if (error instanceof PyError) return error.message
    throw error
  }
}
