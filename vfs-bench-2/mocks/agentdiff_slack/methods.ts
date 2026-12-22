/**
 * Upstream's Slack methods (backend/src/services/slack/api/methods.py),
 * each handler statement for statement: the parameters as
 * `_get_params_async` reads them, the conversation and user serializers,
 * blocks' validation and their mrkdwn, and search.
 */
import { createHash } from 'node:crypto'

import { isDict, str as pyStr, strip, truthy } from '../automationbench/py.ts'
import { jsonLoads } from '../automationbench/pyjson.ts'
import { Internal, ValueErrorPy, fromIsoformat, isoOfMs, isoformat, jsonBody, type Row, type Unit } from '../agentdiff/store.ts'
import * as ops from './ops.ts'
import { DbError, type Req, SlackAPIError, get, get2, key, slackError } from './ops.ts'

type R = Row & Record<string, any>
type Params = Record<string, unknown>

export const COMMON_REACTIONS = new Set([
  'raised_hands', 'bow', 'thumbsup', 'thumbsdown', 'clap', 'tada', 'dart', 'joy', '+1', '-1', 'eyes', 'heart', 'fire',
  'rocket', 'check', 'x', 'wave', 'pray', 'thinking', 'shrug', 'facepalm', 'grimacing', 'sweat_smile', 'zzz', 'coffee',
  'pizza', 'finish_flag', 'blob_smiley', 'alert', 'mic-drop', 'cool-doge', 'thankyou', 'party_blob', 'partyparrot',
  'this_is_fine', 'extreme-teamwork', 'done', 'loading', 'huh', 'dumpster-fire', 'blob-yes', 'blob-no', 'blob_help',
  'chefs-kiss', 'troll', '1000', 'catjam', 'keanu-thanks', 'art', 'honey_pot', 'sunrise',
])

// --- Python's values ---

const typeName = (v: unknown) =>
  v === null ? 'NoneType' : Array.isArray(v) ? 'list' : typeof v === 'string' ? 'str' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? 'int' : isDict(v) ? 'dict' : typeof v

/** `d.get(key, fallback)` on what must be a dict. */
function pget(d: unknown, k: string, fallback: unknown = null): unknown {
  if (!isDict(d)) throw new Internal(`'${typeName(d)}' object has no attribute 'get'`)
  return Object.hasOwn(d, k) ? d[k] : fallback
}

/** A str, or Python's AttributeError for a str method on anything else. */
function asStr(v: unknown, method: string): string {
  if (typeof v !== 'string') throw new Internal(`'${typeName(v)}' object has no attribute '${method}'`)
  return v
}

/** `len(v)`. */
function pyLen(v: unknown): number {
  if (typeof v === 'string') return [...v].length
  if (Array.isArray(v)) return v.length
  if (isDict(v)) return Object.keys(v).length
  throw new Internal(`object of type '${typeName(v)}' has no len()`)
}

/** Python's `for c in v`. */
function pyIter(v: unknown): unknown[] {
  if (typeof v === 'string') return [...v]
  if (Array.isArray(v)) return v
  if (isDict(v)) return Object.keys(v)
  throw new Internal(`'${typeName(v)}' object is not iterable`)
}

/** `str.islower()` and `str.isdigit()` of one character. */
const isLower = (c: string) => c.toLowerCase() === c && c.toUpperCase() !== c
const isDigit = (c: string) => /^[\p{Nd}²³¹⁰⁴-⁹₀-₉①-⑨]$/u.test(c)

/** A channel name's rule: lowercase letters, digits, - and _. */
function validName(name: unknown): boolean {
  return pyIter(name).every((c) => {
    if (typeof c !== 'string') throw new Internal(`'${typeName(c)}' object has no attribute 'islower'`)
    return isLower(c) || isDigit(c) || '-_'.includes(c)
  })
}

class TypeErrorPy extends Internal {}

/** Python's `int(v)`: a str's digits (whitespace, sign, underscores), a float truncated. */
function pyInt(v: unknown): number {
  if (typeof v === 'boolean') return v ? 1 : 0
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Internal('cannot convert float infinity to integer')
    return Math.trunc(v)
  }
  if (typeof v === 'string') {
    const m = /^\s*([+-]?)(\d+(?:_\d+)*)\s*$/u.exec(v)
    if (m === null) throw new ValueErrorPy(`invalid literal for int() with base 10: '${v}'`)
    const n = Number(m[2]!.replace(/_/g, ''))
    return m[1] === '-' ? -n : n
  }
  if (v !== null && typeof v === 'object' && 'valueOf' in v && typeof (v as { valueOf(): unknown }).valueOf() === 'number') {
    return Math.trunc((v as { valueOf(): number }).valueOf())
  }
  throw new TypeErrorPy("int() argument must be a string, a bytes-like object or a real number, not 'NoneType'")
}

/** `int(params.get(k, fallback))`, its ValueError and TypeError as the code given. */
function intParam(params: Params, k: string, fallback: number, code: string): number {
  try {
    return pyInt(pget(params, k, fallback))
  } catch (e) {
    if (e instanceof ValueErrorPy || e instanceof TypeErrorPy) slackError(code)
    throw e
  }
}

/** Python's `float(v)`. */
function pyFloat(v: unknown): number {
  if (typeof v === 'boolean') return v ? 1 : 0
  if (typeof v === 'number') return v
  if (typeof v === 'string') {
    const t = v.trim().replace(/(\d)_(?=\d)/g, '$1')
    if (/^[+-]?(\d+\.?\d*(e[+-]?\d+)?|\.\d+(e[+-]?\d+)?)$/i.test(t)) return Number(t)
    if (/^[+-]?(inf|infinity)$/i.test(t)) return t.startsWith('-') ? -Infinity : Infinity
    if (/^[+-]?nan$/i.test(t)) return NaN
    throw new ValueErrorPy(`could not convert string to float: '${v}'`)
  }
  if (v !== null && typeof v === 'object' && typeof (v as { valueOf(): unknown }).valueOf() === 'number') return (v as { valueOf(): number }).valueOf()
  throw new Internal(`float() argument must be a string or a real number, not '${typeName(v)}'`)
}

/** `datetime.fromtimestamp(x)` in upstream's zone (UTC), naive, as isoformat. */
function fromTimestamp(x: number): string {
  if (Number.isNaN(x)) throw new ValueErrorPy('Invalid value NaN (not a number)')
  if (!Number.isFinite(x) || Math.abs(x) > 253402300799) throw new Internal('timestamp out of range')
  let secs = Math.floor(x)
  let us = (x - secs) * 1e6
  const r = Math.round(us)
  us = Math.abs(us - Math.trunc(us) - 0.5) < 1e-9 && r % 2 === 1 ? r - 1 : r
  if (us >= 1e6) {
    secs += 1
    us -= 1e6
  }
  const base = isoOfMs(secs * 1000)
  return us === 0 ? base : `${base}.${String(us).padStart(6, '0')}`
}

/** `int(dt.timestamp())` of a naive isoformat, in UTC. */
const epochOf = (iso: unknown) => Math.floor(Date.parse(`${String(iso).slice(0, 19)}Z`) / 1000)

// --- Upstream's helpers ---

/** `_parse_bool_param(value, default)`. */
function parseBool(v: unknown, fallback = false): boolean {
  if (v === null || v === undefined) return fallback
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') return v.toLowerCase() === 'true'
  return fallback
}

/** `_boolean(value)`. */
function boolean(v: unknown): boolean | null {
  if (v === null || v === undefined) return null
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const l = strip(v).toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(l)) return true
    if (['false', '0', 'no', 'off'].includes(l)) return false
  }
  return truthy(v)
}

/** `_resolve_channel_id(channel, session)`. */
function resolveChannelId(u: Unit, channel: unknown): unknown {
  if (!truthy(channel)) return channel
  const name = asStr(channel, 'lstrip').replace(/^#+/, '')
  if ((name.startsWith('C') || name.startsWith('D') || name.startsWith('G')) && [...name].length > 5) return name
  const found = u.select('channels', 'channel_name = ?', [name])
  if (found.length > 1) throw new Internal('Multiple rows were found when one or none was required')
  if (found[0]) return found[0].channel_id
  return channel
}

/** `_resolve_channel_id` where the handler answers its AttributeError with channel_not_found. */
function resolveOrNotFound(u: Unit, channel: unknown): unknown {
  try {
    return resolveChannelId(u, channel)
  } catch (e) {
    if (e instanceof Internal && /has no attribute/.test(e.message)) slackError('channel_not_found')
    throw e
  }
}

const INVALID_ARGS = (field: string) => ({
  extra: { response_metadata: { messages: [`[ERROR] missing required field: ${field}`] } },
})

/** `_normalize_reaction_name(name)`. */
function normalizeReaction(name: unknown): string | null {
  if (name === null || name === undefined) return null
  let cleaned = strip(pyStr(name as never))
  if (cleaned.startsWith(':') && cleaned.endsWith(':')) cleaned = cleaned.replace(/^:+|:+$/g, '')
  if (cleaned.includes('::')) cleaned = cleaned.split('::')[0]!
  return cleaned.toLowerCase()
}

/** `_has_content(value)`. */
function hasContent(v: unknown): boolean {
  if (v === null || v === undefined) return false
  if (typeof v === 'string') return !['', '[]', '{}'].includes(strip(v))
  if (Array.isArray(v) || isDict(v)) return truthy(v)
  return true
}

function elementToMrkdwn(item: unknown, inCode = false): string {
  const t = pget(item, 'type', '')
  if (t === 'text') {
    let text: unknown = pget(item, 'text', '')
    if (inCode) return text as string
    const style = pget(item, 'style', {})
    if (truthy(pget(style, 'bold'))) text = `*${pyStr(text as never)}*`
    if (truthy(pget(style, 'italic'))) text = `_${pyStr(text as never)}_`
    if (truthy(pget(style, 'strike'))) text = `~${pyStr(text as never)}~`
    if (truthy(pget(style, 'code'))) text = `\`${pyStr(text as never)}\``
    return text as string
  }
  if (t === 'user') return `<@${pyStr(pget(item, 'user_id', '') as never)}>`
  if (t === 'channel') return `<#${pyStr(pget(item, 'channel_id', '') as never)}>`
  if (t === 'link') {
    const url = pget(item, 'url', '')
    return `<${pyStr(url as never)}|${pyStr(pget(item, 'text', url) as never)}>`
  }
  if (t === 'emoji') return `:${pyStr(pget(item, 'name', '') as never)}:`
  return ''
}

/** `"".join(parts)` of what may not all be str. */
function joinStr(parts: unknown[], sep = ''): string {
  for (const p of parts) if (typeof p !== 'string') throw new Internal(`sequence item: expected str instance, ${typeName(p)} found`)
  return parts.join(sep)
}

/** `_blocks_to_mrkdwn(blocks)`. */
function blocksToMrkdwn(blocks: unknown[]): string {
  if (blocks.length === 0) return ''
  const parts: unknown[] = []
  for (const block of blocks) {
    const bt = pget(block, 'type', '')
    if (bt === 'rich_text') {
      for (const element of pyIter(pget(block, 'elements', []))) {
        const et = pget(element, 'type', '')
        if (et === 'rich_text_section') {
          for (const item of pyIter(pget(element, 'elements', []))) parts.push(elementToMrkdwn(item))
        } else if (et === 'rich_text_list') {
          const style = pget(element, 'style', 'bullet')
          pyIter(pget(element, 'elements', [])).forEach((listItem, idx) => {
            const prefix = style === 'ordered' ? `${idx + 1}. ` : '• '
            parts.push(prefix + joinStr(pyIter(pget(listItem, 'elements', [])).map((el) => elementToMrkdwn(el))))
          })
        } else if (et === 'rich_text_preformatted') {
          parts.push('```' + joinStr(pyIter(pget(element, 'elements', [])).map((i) => elementToMrkdwn(i, true))) + '```')
        } else if (et === 'rich_text_quote') {
          parts.push('>' + joinStr(pyIter(pget(element, 'elements', [])).map((i) => elementToMrkdwn(i))))
        }
      }
    } else if (bt === 'section') {
      const textObj = pget(block, 'text', {})
      if (pget(textObj, 'type') === 'mrkdwn') parts.push(pget(textObj, 'text', ''))
      else if (pget(textObj, 'type') === 'plain_text') parts.push(pget(textObj, 'text', ''))
    }
  }
  return parts.length > 0 ? joinStr(parts, '\n') : ''
}

const VALID_BLOCK_TYPES = new Set(['rich_text', 'markdown', 'section', 'header', 'divider', 'image', 'context', 'actions', 'input', 'file', 'video', 'table', 'context_actions'])
const VALID_RICH_TEXT_ELEMENTS = new Set(['rich_text_section', 'rich_text_list', 'rich_text_preformatted', 'rich_text_quote'])
const VALID_RICH_TEXT_INNER_ELEMENTS = new Set(['text', 'emoji', 'link', 'user', 'usergroup', 'channel', 'broadcast', 'color', 'date'])
const MAX_BLOCKS = 50

class BlockValidationError extends Error {
  readonly pointer: string
  constructor(message: string, pointer: string) {
    super(message)
    this.pointer = pointer
  }
}

/** Python's `x in {...}` of a set: an unhashable x is a TypeError. */
function inSet(set: Set<string>, v: unknown): boolean {
  if (Array.isArray(v) || isDict(v)) throw new Internal(`unhashable type: '${typeName(v)}'`)
  return typeof v === 'string' && set.has(v)
}

function validateInner(elements: unknown, base: string): void {
  if (!Array.isArray(elements)) throw new BlockValidationError('elements must be an array', `${base}/elements`)
  elements.forEach((elem, i) => {
    if (!isDict(elem)) throw new BlockValidationError('element must be an object', `${base}/elements/${i}`)
    const t = pget(elem, 'type')
    if (!inSet(VALID_RICH_TEXT_INNER_ELEMENTS, t)) throw new BlockValidationError(`unsupported type: ${pyStr(t as never)}`, `${base}/elements/${i}/type`)
  })
}

function validateRichText(elements: unknown, base: string): void {
  if (!Array.isArray(elements)) throw new BlockValidationError('elements must be an array', base)
  elements.forEach((elem, i) => {
    if (!isDict(elem)) throw new BlockValidationError('element must be an object', `${base}/${i}`)
    const t = pget(elem, 'type')
    if (!inSet(VALID_RICH_TEXT_ELEMENTS, t)) throw new BlockValidationError(`unsupported type: ${pyStr(t as never)}`, `${base}/${i}/type`)
    const inner = pget(elem, 'elements')
    if (inner !== null) validateInner(inner, `${base}/${i}`)
  })
}

/** `"k" in block and block["k"]`. */
const present = (block: R, k: string) => Object.hasOwn(block, k) && truthy(block[k])

function validateBlock(block: unknown, index: number): void {
  const pointer = `/blocks/${index}`
  if (!isDict(block)) throw new BlockValidationError('block must be an object', pointer)
  const b = block as R
  const t = pget(b, 'type')
  if (!truthy(t)) throw new BlockValidationError('missing required field: type', pointer)
  if (!inSet(VALID_BLOCK_TYPES, t)) throw new BlockValidationError(`unsupported type: ${pyStr(t as never)}`, `${pointer}/type`)
  if (t === 'rich_text') {
    if (!Object.hasOwn(b, 'elements')) throw new BlockValidationError('missing required field: elements', pointer)
    validateRichText(b.elements, `${pointer}/elements`)
  } else if (t === 'section') {
    if (!present(b, 'text') && !present(b, 'fields') && !present(b, 'accessory')) {
      throw new BlockValidationError('must define either `text` or `fields`', `${pointer}/type`)
    }
  } else if (t === 'header' || t === 'markdown') {
    if (!present(b, 'text')) throw new BlockValidationError('missing required field: text', pointer)
  } else if (t === 'image') {
    if (!Object.hasOwn(b, 'image_url') && !Object.hasOwn(b, 'slack_file')) {
      throw new BlockValidationError('missing required field: image_url or slack_file', pointer)
    }
    if (!Object.hasOwn(b, 'alt_text')) throw new BlockValidationError('missing required field: alt_text', pointer)
  } else if (t === 'context' || t === 'actions') {
    if (!present(b, 'elements')) throw new BlockValidationError('missing required field: elements', pointer)
  } else if (t === 'input') {
    if (!Object.hasOwn(b, 'element')) throw new BlockValidationError('missing required field: element', pointer)
    if (!Object.hasOwn(b, 'label')) throw new BlockValidationError('missing required field: label', pointer)
  } else if (t === 'table') {
    if (!present(b, 'rows')) throw new BlockValidationError('missing required field: rows', pointer)
  }
}

/** `_validate_blocks(blocks)`. */
function validateBlocks(blocks: unknown): unknown[] | null {
  if (blocks === null || blocks === undefined) return null
  if (typeof blocks === 'string') {
    const s = strip(blocks)
    if (!s || s === '[]' || s === 'null') return null
    try {
      blocks = jsonLoads(s)
    } catch (e) {
      if (e instanceof Error && 'type' in e) slackError('invalid_blocks_format')
      throw e
    }
  }
  if (!Array.isArray(blocks)) slackError('invalid_blocks_format')
  if (blocks.length === 0) return null
  if (blocks.length > MAX_BLOCKS) {
    slackError('invalid_blocks', {
      extra: { response_metadata: { messages: [`[ERROR] no more than ${MAX_BLOCKS} items allowed [json-pointer:/blocks]`] } },
    })
  }
  try {
    blocks.forEach((b, i) => validateBlock(b, i))
  } catch (e) {
    if (!(e instanceof BlockValidationError)) throw e
    slackError('invalid_blocks', { extra: { response_metadata: { messages: [`[ERROR] ${e.message} [json-pointer:${e.pointer}]`] } } })
  }
  return blocks
}

/** `_get_env_team_id(request, channel_id=..., actor_user_id=...)`. */
function envTeamId(u: Unit, channelId: unknown, actor: unknown): string {
  if (channelId !== undefined) {
    const ch = get(u, 'channels', channelId)
    if (ch === null) slackError('channel_not_found')
    return (ch.team_id as string | null) || ''
  }
  const m = u.select('user_teams', 'user_id IS ?', [key(actor)], 'ORDER BY rowid LIMIT 1')[0]
  if (m === undefined) slackError('user_not_found')
  return m.team_id as string
}

const channelMembers = (u: Unit, channelId: string): string[] =>
  (u.db.prepare('SELECT user_id FROM channel_members WHERE channel_id = ? ORDER BY rowid').all(channelId) as { user_id: string }[]).map((r) => r.user_id)

const topic = (text: unknown) => ({ value: truthy(text) ? text : '', creator: '', last_set: 0 })

const LIST_KEYS = new Set([
  'id', 'name', 'is_channel', 'is_group', 'is_im', 'created', 'creator', 'is_archived', 'is_general', 'unlinked', 'name_normalized',
  'is_shared', 'is_ext_shared', 'is_org_shared', 'pending_shared', 'is_pending_ext_shared', 'is_member', 'is_private', 'is_mpim',
  'updated', 'topic', 'purpose', 'previous_names', 'num_members', 'priority',
])

/** `_serialize_conversation(...)`. */
function serializeConversation(
  u: Unit,
  ch: R,
  o: {
    actorId: string
    teamId: string | null
    flavor?: 'info' | 'list'
    includeNumMembers?: boolean
    includeLocale?: boolean
    creatorId?: string | null
    isMember?: boolean
  },
): R {
  const flavor = o.flavor ?? 'info'
  const effectiveTeamId = o.teamId || (ch.team_id as string | null) || 'T00000000'
  const createdTs = truthy(ch.created_at) ? epochOf(ch.created_at) : Math.floor(u.peekMs() / 1000)
  const updatedTs = createdTs
  if (ch.is_dm) {
    const memberIds = channelMembers(u, ch.channel_id as string)
    const other = memberIds.find((m) => m !== o.actorId)
    const latest = u.select('messages', 'channel_id = ?', [ch.channel_id as string], `ORDER BY ${ops.desc('created_at')}, message_id DESC LIMIT 1`)[0]
    let latestPayload: R | null = null
    let lastRead = '0000000000.000000'
    if (latest !== undefined) {
      latestPayload = { type: 'message', user: latest.user_id, text: truthy(latest.message_text) ? latest.message_text : '', ts: latest.message_id }
      lastRead = (latest.message_id as string) || '0000000000.000000'
    }
    const payload: R = {
      id: ch.channel_id,
      created: createdTs,
      is_im: true,
      is_org_shared: false,
      user: other ?? o.actorId,
      last_read: lastRead,
      latest: latestPayload,
      unread_count: 0,
      unread_count_display: 0,
      is_open: true,
      priority: 0,
    }
    if (o.includeLocale) payload.locale = 'en-US'
    if (o.includeNumMembers) payload.num_members = memberIds.length
    return payload
  }
  let memberIds: string[] = []
  if (o.includeNumMembers || ch.is_gc || ch.is_private || flavor === 'info') memberIds = channelMembers(u, ch.channel_id as string)
  const base: R = {
    id: ch.channel_id,
    name: ch.channel_name,
    is_channel: !ch.is_private && !ch.is_gc,
    is_group: ch.is_private && !ch.is_gc,
    is_im: false,
    is_mpim: ch.is_gc,
    is_private: Boolean(ch.is_private || ch.is_gc),
    created: createdTs,
    creator: o.creatorId || o.actorId,
    is_archived: ch.is_archived,
    is_general: ch.channel_name === 'general',
    unlinked: 0,
    name_normalized: ch.channel_name,
    is_shared: false,
    is_ext_shared: false,
    is_org_shared: false,
    pending_shared: [],
    is_pending_ext_shared: false,
    is_member: o.isMember ?? true,
    topic: topic(ch.topic_text),
    purpose: topic(ch.purpose_text),
    previous_names: [],
    updated: updatedTs,
    priority: 0,
  }
  if (ch.is_gc) {
    base.is_channel = false
    base.is_group = true
    base.is_mpim = true
    base.is_private = true
  }
  if (o.includeNumMembers) base.num_members = memberIds.length
  if (flavor === 'info') {
    Object.assign(base, {
      context_team_id: effectiveTeamId,
      parent_conversation: null,
      is_frozen: false,
      is_read_only: false,
      is_thread_only: false,
      last_read: '0000000000.000000',
      latest: null,
      is_open: !ch.is_archived,
      shared_team_ids: effectiveTeamId ? [effectiveTeamId] : [],
      pending_connected_team_ids: [],
    })
    if (o.includeLocale) base.locale = 'en-US'
  }
  if (flavor === 'list') return Object.fromEntries(Object.entries(base).filter(([k]) => LIST_KEYS.has(k)))
  return base
}

/** `_serialize_user(user, session, team_id)`. */
function serializeUser(u: Unit, user: R, teamId: string | null): R {
  const realName = truthy(user.real_name) ? user.real_name : user.username
  const displayName = truthy(user.display_name) ? user.display_name : user.username
  const avatarHash = createHash('md5').update(String(user.user_id), 'utf8').digest('hex').slice(0, 10)
  const avatar = `https://secure.gravatar.com/avatar/${avatarHash}`
  let isAdmin = false
  let isOwner = false
  if (teamId !== null) {
    const ut = get2(u, 'user_teams', user.user_id, teamId)
    if (ut && truthy(ut.role)) {
      isOwner = ut.role === 'owner'
      isAdmin = ut.role === 'admin' || ut.role === 'owner'
    }
  }
  const isBot = truthy(user.is_bot) ? user.is_bot : false
  const team = teamId || 'T01WORKSPACE'
  return {
    id: user.user_id,
    team_id: team,
    name: user.username,
    deleted: user.is_active !== null ? !user.is_active : false,
    color: '9f69e7',
    real_name: realName,
    tz: truthy(user.timezone) ? user.timezone : 'America/Los_Angeles',
    tz_label: 'Pacific Standard Time',
    tz_offset: -28800,
    profile: {
      title: truthy(user.title) ? user.title : '',
      phone: '',
      skype: '',
      real_name: realName,
      real_name_normalized: realName,
      display_name: displayName,
      display_name_normalized: displayName,
      status_text: '',
      status_emoji: '',
      avatar_hash: avatarHash,
      email: user.email,
      image_24: `${avatar}?s=24`,
      image_32: `${avatar}?s=32`,
      image_48: `${avatar}?s=48`,
      image_72: `${avatar}?s=72`,
      image_192: `${avatar}?s=192`,
      image_512: `${avatar}?s=512`,
      team,
    },
    is_admin: isAdmin,
    is_owner: isOwner,
    is_primary_owner: isOwner,
    is_restricted: false,
    is_ultra_restricted: false,
    is_bot: isBot,
    is_app_user: isBot,
    updated: truthy(user.created_at) ? epochOf(user.created_at) : 0,
    has_2fa: false,
  }
}

// --- Cursors ---

/** `_encode_cursor(offset)`. */
export function encodeCursor(offset: number): string {
  return Buffer.from(`{"offset": ${offset}}`).toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
}

/** `_decode_cursor(cursor)`: any failure a ValueError. */
function decodeCursor(cursor: unknown): number {
  if (cursor === '*') return 0
  try {
    const raw = asStr(cursor, 'encode')
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .replace(/[^A-Za-z0-9+/=]/g, '')
    const data = raw.replace(/=+$/, '')
    if (data.length % 4 === 1 || raw.length % 4 !== 0) throw new Error('Incorrect padding')
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(raw, 'base64'))
    const payload = jsonLoads(decoded)
    const offset = pyInt(pget(payload, 'offset', 0))
    if (offset < 0) throw new Error('negative')
    return offset
  } catch {
    throw new ValueErrorPy('invalid_cursor')
  }
}

function cursorParam(params: Params, code: string): number {
  const c = pget(params, 'cursor')
  if (c === null || c === '') return 0
  try {
    return decodeCursor(c)
  } catch (e) {
    if (e instanceof ValueErrorPy) slackError(code)
    throw e
  }
}

/** `datetime.fromtimestamp(float(param))`, ValueError answered with `code`. */
function tsParam(v: unknown, code: string): string | null {
  if (!truthy(v)) return null
  try {
    return fromTimestamp(pyFloat(v))
  } catch (e) {
    if (e instanceof ValueErrorPy) slackError(code)
    throw e
  }
}

// --- Handlers ---

type Handler = (req: Req, params: Params) => R

const principal = (u: Unit): string => {
  const id = u.env('impersonate_user_id')
  if (id !== null && id.trim() !== '') return id
  slackError('user_not_found')
}

const messageObj = (m: R): R => ({ type: 'message', user: m.user_id, text: truthy(m.message_text) ? m.message_text : '', ts: m.message_id })

function chatPostMessage({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const text = pget(p, 'text')
  const threadTs = pget(p, 'thread_ts')
  const attachments = pget(p, 'attachments')
  const blocksRaw = pget(p, 'blocks')
  const userId = principal(u)
  if (!truthy(channel)) slackError('invalid_arguments', INVALID_ARGS('channel'))
  const blocks = validateBlocks(blocksRaw)
  if (!hasContent(text) && !hasContent(attachments) && blocks === null) slackError('no_text')
  const channelId = resolveChannelId(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (truthy(ch.is_archived)) slackError('is_archived')
  if (get2(u, 'channel_members', channelId, userId) === null) slackError('not_in_channel')
  let messageText: unknown
  if (typeof text === 'string' && hasContent(text)) messageText = text
  else if (hasContent(text)) messageText = pyStr(text as never)
  else if (blocks !== null) messageText = blocksToMrkdwn(blocks)
  else messageText = ''
  const message = ops.sendMessage(u, { channelId: channelId as string, userId, messageText, parentId: threadTs, blocks })
  const obj = messageObj(message)
  if (hasContent(attachments)) obj.attachments = attachments
  if (message.blocks !== null) obj.blocks = message.blocks
  if (truthy(message.parent_id)) obj.thread_ts = message.parent_id
  return { ok: true, channel, ts: message.message_id, message: obj }
}

function chatUpdate({ u }: Req, p: Params): R {
  const ts = pget(p, 'ts')
  const text = pget(p, 'text')
  const channel = pget(p, 'channel')
  const attachments = pget(p, 'attachments')
  const blocksRaw = pget(p, 'blocks')
  if (!truthy(channel) || !truthy(ts)) slackError('invalid_form_data')
  const blocks = validateBlocks(blocksRaw)
  if (!hasContent(text) && !hasContent(attachments) && blocks === null) slackError('no_text')
  const actor = principal(u)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (truthy(ch.is_archived)) slackError('is_inactive')
  const msg = get(u, 'messages', ts)
  if (msg === null) slackError('message_not_found')
  if (msg.channel_id !== channelId) slackError('message_not_found')
  if (msg.user_id !== actor) slackError('cant_update_message')
  let messageText: unknown
  if (hasContent(text)) messageText = typeof text === 'string' ? text : pyStr(text as never)
  else if (blocks !== null) messageText = blocksToMrkdwn(blocks)
  else messageText = truthy(msg.message_text) ? msg.message_text : ''
  const message = ops.updateMessage(u, ts as string, messageText, blocks)
  const text2 = truthy(message.message_text) ? message.message_text : ''
  const payload = messageObj(message)
  const response: R = { ok: true, channel, ts: message.message_id, text: text2, message: payload }
  if (hasContent(attachments)) payload.attachments = attachments
  if (message.blocks !== null) payload.blocks = message.blocks
  if (truthy(message.parent_id)) payload.thread_ts = message.parent_id
  return response
}

function chatDelete(req: Req, p: Params): R {
  const { u } = req
  const channel = pget(p, 'channel')
  const ts = pget(p, 'ts')
  if (!truthy(channel) || !truthy(ts)) slackError('invalid_form_data')
  const actor = principal(u)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const msg = get(u, 'messages', ts)
  if (msg === null || msg.channel_id !== channelId) slackError('message_not_found')
  if (msg.user_id !== actor) slackError('cant_delete_message')
  ops.deleteMessage(req, ts as string)
  return { ok: true, channel, ts }
}

function conversationsCreate({ u }: Req, p: Params): R {
  const name = pget(p, 'name')
  const isPrivate = pget(p, 'is_private', false)
  if (!truthy(name)) slackError('invalid_arguments', INVALID_ARGS('name'))
  if (pyLen(name) > 80) slackError('invalid_name_maxlength')
  if (!validName(name)) slackError('invalid_name_specials')
  const actor = principal(u)
  const teamId = envTeamId(u, undefined, actor)
  const ch = ops.createChannel(u, name as string, teamId)
  if (truthy(isPrivate)) ch.is_private = true
  ops.joinChannel(u, ch.channel_id as string, actor)
  return { ok: true, channel: serializeConversation(u, ch, { actorId: actor, teamId, flavor: 'info', creatorId: actor }) }
}

function conversationsList({ u }: Req, p: Params): R {
  let limit = intParam(p, 'limit', 100, 'invalid_arguments')
  limit = Math.max(1, Math.min(limit, 1000))
  const offset = cursorParam(p, 'invalid_arguments')
  const excludeArchived = parseBool(pget(p, 'exclude_archived'), false)
  const typesParam = pget(p, 'types', 'public_channel')
  const userId = principal(u)
  const teamId = envTeamId(u, undefined, userId)
  const requested = new Set(asStr(typesParam, 'split').split(',').map((t) => strip(t)))
  const all: R[] = []
  if (requested.has('public_channel')) {
    for (const ch of ops.listPublicChannels(u, teamId)) if (!ch.is_dm && !ch.is_gc && !ch.is_private) all.push(ch)
  }
  if (['private_channel', 'im', 'mpim'].some((t) => requested.has(t))) {
    for (const ch of ops.listUserChannels(u, userId, teamId)) {
      if (ch.is_private && !ch.is_dm && !ch.is_gc && requested.has('private_channel')) all.push(ch)
      else if (ch.is_dm && requested.has('im')) all.push(ch)
      else if (ch.is_gc && requested.has('mpim')) all.push(ch)
    }
  }
  const seen = new Set<unknown>()
  let filtered = all.filter((ch) => {
    if (seen.has(ch.channel_id)) return false
    seen.add(ch.channel_id)
    return !(excludeArchived && ch.is_archived)
  })
  filtered = filtered.slice(offset)
  const hasMore = filtered.length > limit
  if (hasMore) filtered = filtered.slice(0, limit)
  const data = filtered.map((ch) => serializeConversation(u, ch, { actorId: userId, teamId, flavor: 'list', includeNumMembers: true }))
  return { ok: true, channels: data, response_metadata: { next_cursor: hasMore ? encodeCursor(offset + limit) : '' } }
}

function conversationsHistory({ u }: Req, p: Params): R {
  let channel = pget(p, 'channel')
  const limit = intParam(p, 'limit', 100, 'invalid_limit')
  if (limit < 1 || limit > 999) slackError('invalid_limit')
  const cursor = cursorParam(p, 'invalid_cursor')
  const oldestParam = pget(p, 'oldest')
  const latestParam = pget(p, 'latest')
  const inclusive = parseBool(pget(p, 'inclusive'), false)
  if (!truthy(channel)) slackError('invalid_arguments', INVALID_ARGS('channel'))
  channel = pyStr(channel as never)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const actor = principal(u)
  if (get2(u, 'channel_members', channelId, actor) === null) slackError('not_in_channel')
  const teamId = envTeamId(u, channelId, actor)
  const oldest = tsParam(oldestParam, 'invalid_ts_oldest')
  const latest = tsParam(latestParam, 'invalid_ts_latest')
  let messages = ops.listChannelHistory(u, {
    channelId: channelId as string,
    userId: actor,
    teamId,
    limit: limit + 1,
    offset: cursor,
    oldest,
    latest,
    inclusive,
  })
  const hasMore = messages.length > limit
  if (hasMore) messages = messages.slice(0, limit)
  const list = messages.map((m) => {
    const o: R = { type: 'message', user: m.user_id, text: m.message_text, ts: m.message_id }
    if (truthy(m.parent_id)) o.thread_ts = m.parent_id
    if (m.blocks !== null) o.blocks = m.blocks
    return o
  })
  const response: R = {
    ok: true,
    messages: list,
    has_more: hasMore,
    pin_count: 0,
    response_metadata: { next_cursor: hasMore ? encodeCursor(cursor + limit) : '' },
  }
  if (truthy(latestParam)) response.latest = latestParam
  return response
}

function conversationsReplies({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const threadTs = pget(p, 'ts')
  if (!truthy(channel)) slackError('channel_not_found')
  if (!truthy(threadTs)) slackError('thread_not_found')
  const limit = intParam(p, 'limit', 100, 'invalid_limit')
  if (limit < 1 || limit > 1000) slackError('invalid_limit')
  const cursor = cursorParam(p, 'invalid_cursor')
  const inclusive = parseBool(pget(p, 'inclusive'), false)
  const oldest = tsParam(pget(p, 'oldest'), 'invalid_ts_oldest')
  const latest = tsParam(pget(p, 'latest'), 'invalid_ts_latest')
  const actor = principal(u)
  const channelId = resolveChannelId(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (get2(u, 'channel_members', channelId, actor) === null) slackError('not_in_channel')
  const teamId = envTeamId(u, channelId, actor)
  const threadMessage = get(u, 'messages', threadTs)
  if (threadMessage === null || threadMessage.channel_id !== channelId) slackError('thread_not_found')
  let rootTs: string
  let root: R
  if (truthy(threadMessage.parent_id)) {
    rootTs = threadMessage.parent_id as string
    const r = get(u, 'messages', rootTs)
    if (r === null || r.channel_id !== channelId) slackError('thread_not_found')
    root = r
  } else {
    rootTs = threadMessage.message_id as string
    root = threadMessage
  }
  let thread = ops.listThreadMessages(u, {
    channelId: channelId as string,
    userId: actor,
    teamId,
    root: rootTs,
    limit: limit + 1,
    offset: cursor,
    oldest,
    latest,
    inclusive,
  })
  const hasMore = thread.length > limit
  if (hasMore) thread = thread.slice(0, limit)
  const replyCount = ops.countThreadReplies(u, channelId as string, rootTs)
  const lastRead = thread.length > 0 ? thread[thread.length - 1]!.message_id : root.message_id
  const payload = thread.map((m) => {
    const o: R = { ...messageObj(m), thread_ts: rootTs }
    if (m.message_id === rootTs) {
      o.reply_count = replyCount
      o.subscribed = true
      o.last_read = lastRead
      o.unread_count = 0
    } else o.parent_user_id = root.user_id
    if (m.blocks !== null) o.blocks = m.blocks
    return o
  })
  return { ok: true, messages: payload, has_more: hasMore, response_metadata: { next_cursor: hasMore ? encodeCursor(cursor + thread.length) : '' } }
}

function conversationsJoin({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  if (channel === null) slackError('channel_not_found')
  const channelId = resolveChannelId(u, channel)
  const actor = principal(u)
  const teamId = envTeamId(u, channelId, actor)
  const ch = get(u, 'channels', channelId)!
  if (truthy(ch.is_archived)) slackError('is_archived')
  const already = get2(u, 'channel_members', channelId, actor) !== null
  if (!already) ops.joinChannel(u, channelId as string, actor)
  const response: R = {
    ok: true,
    channel: serializeConversation(u, ch, { actorId: actor, teamId, flavor: 'info', includeNumMembers: true, isMember: true }),
  }
  if (already) {
    response.warning = 'already_in_channel'
    response.response_metadata = { warnings: ['already_in_channel'] }
  }
  return response
}

function conversationsInvite({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const usersParam = pget(p, 'users', '')
  const force = Boolean(boolean(pget(p, 'force', false)))
  if (channel === null) slackError('channel_not_found')
  if (!truthy(usersParam)) slackError('no_user')
  const users = asStr(usersParam, 'split')
    .split(',')
    .map((x) => strip(x))
    .filter((x) => x)
  if (users.length === 0) slackError('no_user')
  const channelId = resolveChannelId(u, channel)
  const actor = principal(u)
  const teamId = envTeamId(u, channelId, actor)
  const ch = get(u, 'channels', channelId)!
  if (truthy(ch.is_archived)) slackError('is_archived')
  if (get2(u, 'channel_members', channelId, actor) === null) slackError('not_in_channel')
  const errors: R[] = []
  let successful = 0
  for (const uid of users) {
    if (uid === actor) {
      errors.push({ user: uid, ok: false, error: 'cant_invite_self' })
      continue
    }
    if (get(u, 'users', uid) === null) {
      errors.push({ user: uid, ok: false, error: 'user_not_found' })
      continue
    }
    if (get2(u, 'channel_members', channelId, uid) !== null) {
      errors.push({ user: uid, ok: false, error: 'already_in_channel' })
      continue
    }
    ops.inviteUserToChannel(u, channelId as string, uid)
    successful += 1
  }
  if (errors.length > 0 && (!force || successful === 0)) {
    u.rollbackAll()
    slackError(errors[0]!.error as string, { extra: { errors } })
  }
  const response: R = {
    ok: true,
    channel: serializeConversation(u, ch, { actorId: actor, teamId, flavor: 'info', includeNumMembers: true, isMember: true }),
  }
  if (errors.length > 0 && force) response.errors = errors
  return response
}

function conversationsOpen({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const usersParam = pget(p, 'users')
  const returnIm = Boolean(boolean(pget(p, 'return_im', false)))
  const preventCreation = Boolean(boolean(pget(p, 'prevent_creation', false)))
  const actor = principal(u)
  const teamId = envTeamId(u, undefined, actor)
  if (!truthy(channel) && !truthy(usersParam)) slackError('users_list_not_supplied')
  if (truthy(channel)) {
    const channelId = resolveOrNotFound(u, channel)
    const ch = get(u, 'channels', channelId)
    if (ch === null) slackError('channel_not_found')
    if (returnIm) {
      const serialized = serializeConversation(u, ch, { actorId: actor, teamId: teamId || (ch.team_id as string), flavor: 'info', includeNumMembers: false })
      return { ok: true, already_open: true, channel: serialized }
    }
    return { ok: true, channel: { id: ch.channel_id } }
  }
  const usersValue = typeof usersParam === 'string' ? usersParam : ''
  const userIds = usersValue
    .split(',')
    .map((x) => strip(x))
    .filter((x) => x)
  if (userIds.length === 0) slackError('users_list_not_supplied')
  if (userIds.length > 8) slackError('too_many_users')
  for (const uid of userIds) if (get(u, 'users', uid) === null) slackError('user_not_found')
  if (userIds.length === 1) {
    const dm = ops.findOrCreateDmChannel(u, actor, userIds[0]!, teamId)
    const already = dm.channel_id !== null
    if (preventCreation && !already) {
      u.rollbackAll()
      slackError('channel_not_found')
    }
    if (returnIm) {
      return { ok: true, no_op: already, already_open: already, channel: serializeConversation(u, dm, { actorId: actor, teamId, flavor: 'info' }) }
    }
    return { ok: true, channel: { id: dm.channel_id } }
  }
  const all = [actor, ...userIds].sort()
  let existing: R | null = null
  for (const ch of u.select('channels', 'is_gc = 1 AND team_id = ?', [teamId], 'ORDER BY rowid') as R[]) {
    const members = ops
      .listMembersInChannel(u, ch.channel_id as string, teamId)
      .map((m) => m.user_id as string)
      .sort()
    if (members.length === all.length && members.every((m, i) => m === all[i])) {
      existing = ch
      break
    }
  }
  if (existing) {
    if (returnIm) {
      return { ok: true, no_op: true, already_open: true, channel: serializeConversation(u, existing, { actorId: actor, teamId, flavor: 'info' }) }
    }
    return { ok: true, channel: { id: existing.channel_id } }
  }
  if (preventCreation) slackError('channel_not_found')
  const name = `mpdm-${all.join('-')}`
  const channelId = ops.slackId(u, 'G')
  if (u.count('channels', 'team_id = ? AND channel_name = ?', [teamId, name]) > 0) {
    // The unique name the flush refuses.
    throw new DbError('IntegrityError')
  }
  const mpim = u.add('channels', { channel_id: channelId, channel_name: name, team_id: teamId, is_private: true, is_dm: false, is_gc: true }) as R
  for (const uid of all) ops.joinChannel(u, channelId, uid)
  if (returnIm) return { ok: true, channel: serializeConversation(u, mpim, { actorId: actor, teamId, flavor: 'info' }) }
  return { ok: true, channel: { id: mpim.channel_id } }
}

function conversationsInfo({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const includeLocale = parseBool(pget(p, 'include_locale'), false)
  const includeNumMembers = parseBool(pget(p, 'include_num_members'), false)
  if (!truthy(channel)) slackError('invalid_arguments', INVALID_ARGS('channel'))
  const actor = principal(u)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const teamId = envTeamId(u, channelId, actor)
  const isMember = get2(u, 'channel_members', channelId, actor) !== null
  return { ok: true, channel: serializeConversation(u, ch, { actorId: actor, teamId, flavor: 'info', includeNumMembers, includeLocale, isMember }) }
}

function archiveLike(unarchive: boolean) {
  return ({ u }: Req, p: Params): R => {
    const channel = pget(p, 'channel')
    if (!truthy(channel)) slackError('invalid_arguments', INVALID_ARGS('channel'))
    const channelId = resolveOrNotFound(u, channel)
    const ch = get(u, 'channels', channelId)
    if (ch === null) slackError('channel_not_found')
    if (unarchive) {
      if (!truthy(ch.is_archived)) slackError('not_archived')
      ops.unarchiveChannel(u, channelId as string)
    } else {
      if (truthy(ch.is_archived)) slackError('already_archived')
      if (ch.channel_name === 'general') slackError('cant_archive_general')
      ops.archiveChannel(u, channelId as string)
    }
    return { ok: true }
  }
}

function conversationsRename({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const name = pget(p, 'name')
  if (!truthy(channel)) slackError('channel_not_found')
  if (!truthy(name)) slackError('invalid_name_required')
  if (pyLen(name) > 80) slackError('invalid_name_maxlength')
  if (!validName(name)) slackError('invalid_name_specials')
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (truthy(ch.is_archived)) slackError('is_archived')
  if (ch.channel_name === 'general') slackError('not_authorized')
  ops.renameChannel(u, channelId as string, name)
  const actor = principal(u)
  const teamId = envTeamId(u, channelId, actor)
  const isMember = get2(u, 'channel_members', channelId, actor) !== null
  return { ok: true, channel: serializeConversation(u, ch, { actorId: actor, teamId, flavor: 'info', includeNumMembers: true, isMember }) }
}

function conversationsSetTopic({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const topicText = pget(p, 'topic', '')
  if (!truthy(channel)) slackError('channel_not_found')
  const actor = principal(u)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (truthy(ch.is_archived)) slackError('is_archived')
  if (get2(u, 'channel_members', channelId, actor) === null) slackError('not_in_channel')
  if (topicText !== null && typeof topicText !== 'string' && typeof topicText !== 'number' && typeof topicText !== 'boolean') {
    throw new DbError("can't adapt type")
  }
  ops.setChannelTopic(u, channelId as string, typeof topicText === 'boolean' ? (topicText ? 'true' : 'false') : topicText === null ? null : String(topicText))
  return { ok: true }
}

function conversationsKick({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const user = pget(p, 'user')
  if (channel === null) slackError('channel_not_found')
  if (user === null) slackError('user_not_found')
  const actor = principal(u)
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  if (user === actor) slackError('cant_kick_self')
  if (ch.channel_name === 'general') slackError('cant_kick_from_general')
  if (get2(u, 'channel_members', channelId, user) === null) slackError('not_in_channel')
  ops.kickUserFromChannel(u, channelId as string, user)
  return { ok: true }
}

function conversationsLeave({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  if (channel === null) slackError('channel_not_found')
  const actor = principal(u)
  const chId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', chId)
  if (ch === null) slackError('channel_not_found')
  if (ch.channel_name === 'general') slackError('cant_leave_general')
  if (get2(u, 'channel_members', chId, actor) === null) return { ok: false, not_in_channel: true }
  ops.leaveChannel(u, chId as string, actor)
  return { ok: true }
}

function conversationsMembers({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const limit = intParam(p, 'limit', 100, 'invalid_limit')
  if (limit < 1 || limit > 1000) slackError('invalid_limit')
  const cursor = cursorParam(p, 'invalid_cursor')
  if (!truthy(channel)) slackError('channel_not_found')
  const channelId = resolveChannelId(u, channel)
  const actor = principal(u)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const teamId = envTeamId(u, channelId, actor)
  let members: R[]
  try {
    members = ops.listMembersInChannel(u, channelId as string, teamId, cursor, limit + 1)
  } catch (e) {
    if (e instanceof Internal && !(e instanceof DbError)) {
      if (e.message.includes('Channel not found')) slackError('channel_not_found')
      slackError('fetch_members_failed')
    }
    throw e
  }
  const hasMore = members.length > limit
  if (hasMore) members = members.slice(0, limit)
  return { ok: true, members: members.map((m) => m.user_id), response_metadata: { next_cursor: hasMore ? encodeCursor(cursor + limit) : '' } }
}

/** `payload.get("a") or payload.get("b")`. */
const either = (p: Params, a: string, b: string) => (truthy(pget(p, a)) ? pget(p, a) : pget(p, b))

function reactionsAdd({ u }: Req, p: Params): R {
  const name = pget(p, 'name')
  const channel = either(p, 'channel', 'channel_id')
  const ts = either(p, 'timestamp', 'ts')
  const normalized = normalizeReaction(name)
  if (!normalized) slackError('invalid_name')
  if (!truthy(channel) || !truthy(ts)) slackError('no_item_specified')
  if (!COMMON_REACTIONS.has(normalized)) slackError('invalid_name')
  const actor = principal(u)
  const chId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', chId)
  if (ch === null) slackError('channel_not_found')
  if (truthy(ch.is_archived)) slackError('is_archived')
  const msg = get(u, 'messages', ts)
  if (msg === null) slackError('message_not_found')
  if (msg.channel_id !== chId) slackError('message_not_found')
  if (get2(u, 'channel_members', chId, actor) === null) slackError('not_in_channel')
  if (ops.getReactions(u, msg.message_id).some((r) => r.user_id === actor && r.reaction_type === normalized)) slackError('already_reacted')
  ops.addEmojiReaction(u, msg.message_id as string, actor, normalized)
  return { ok: true }
}

function reactionsRemove({ u }: Req, p: Params): R {
  const name = pget(p, 'name')
  const channel = either(p, 'channel', 'channel_id')
  const ts = either(p, 'timestamp', 'ts')
  const normalized = normalizeReaction(name)
  if (!normalized) slackError('invalid_name')
  if (!truthy(channel) || !truthy(ts)) slackError('no_item_specified')
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const actor = principal(u)
  if (get2(u, 'channel_members', channelId, actor) === null) slackError('not_in_channel')
  const msg = get(u, 'messages', ts)
  if (msg === null || msg.channel_id !== channelId) slackError('message_not_found')
  if (!COMMON_REACTIONS.has(normalized)) slackError('invalid_name')
  const found = ops.getReactions(u, ts).find((r) => r.user_id === actor && r.reaction_type === normalized)
  if (!found) slackError('no_reaction')
  u.delete(found)
  return { ok: true }
}

function reactionsGet({ u }: Req, p: Params): R {
  const channel = pget(p, 'channel')
  const timestamp = pget(p, 'timestamp')
  if (!truthy(channel) || !truthy(timestamp)) slackError('no_item_specified')
  const channelId = resolveOrNotFound(u, channel)
  const ch = get(u, 'channels', channelId)
  if (ch === null) slackError('channel_not_found')
  const msg = get(u, 'messages', timestamp)
  if (msg === null || msg.channel_id !== channelId) slackError('message_not_found')
  const grouped = new Map<string, R>()
  for (const r of ops.getReactions(u, timestamp)) {
    const k = r.reaction_type as string
    if (!grouped.has(k)) grouped.set(k, { name: k, users: [], count: 0 })
    const e = grouped.get(k)!
    ;(e.users as unknown[]).push(r.user_id)
    e.count = (e.count as number) + 1
  }
  const obj: R = { type: 'message', text: msg.message_text, user: msg.user_id, ts: msg.message_id, team: truthy(ch.team_id) ? ch.team_id : 'T00000000' }
  if (grouped.size > 0) obj.reactions = [...grouped.values()]
  return { ok: true, type: 'message', channel: channelId, message: obj }
}

function authTest({ u }: Req): R {
  const actor = principal(u)
  const user = get(u, 'users', actor)
  if (user === null) slackError('user_not_found')
  const teamId = envTeamId(u, undefined, actor)
  const response: R = {
    ok: true,
    url: `https://${teamId}.slack.com/`,
    team: `Workspace ${teamId}`,
    user: truthy(user.display_name) ? user.display_name : truthy(user.real_name) ? user.real_name : user.user_id,
    team_id: teamId,
    user_id: user.user_id,
  }
  if (truthy(user.is_bot)) response.bot_id = `B${[...String(user.user_id)].slice(1).join('')}`
  return response
}

function usersInfo(req: Req, p: Params): R {
  const { u } = req
  const user = pget(p, 'user')
  if (user === null) slackError('user_not_found')
  const includeLocale = parseBool(pget(p, 'include_locale'), false)
  try {
    const row = ops.getUser(u, user)
    const teamId = envTeamId(u, undefined, user)
    const payload = serializeUser(u, row, teamId)
    if (includeLocale) payload.locale = truthy(row.timezone) ? row.timezone : 'en-US'
    return { ok: true, user: payload }
  } catch (e) {
    // `except Exception`, a database error too, whose transaction the
    // commit then rolls back.
    if (e instanceof DbError) req.aborted = true
    slackError('user_not_found')
  }
}

function usersList({ u }: Req, p: Params): R {
  const limit = intParam(p, 'limit', 100, 'invalid_limit')
  if (limit < 1 || limit > 1000) slackError('invalid_limit')
  const cursor = cursorParam(p, 'invalid_cursor')
  const includeLocale = parseBool(pget(p, 'include_locale'), false)
  const actor = principal(u)
  const teamId = envTeamId(u, undefined, actor)
  let users = ops.listUsers(u, teamId, cursor, limit + 1)
  const hasMore = users.length > limit
  if (hasMore) users = users.slice(0, limit)
  const members = users.map((row) => {
    const s = serializeUser(u, row, teamId)
    if (includeLocale) s.locale = truthy(row.timezone) ? row.timezone : 'en-US'
    return s
  })
  return { ok: true, members, cache_ts: Math.floor(u.peekMs() / 1000), response_metadata: { next_cursor: hasMore ? encodeCursor(cursor + limit) : '' } }
}

function usersConversations({ u }: Req, p: Params): R {
  const limit = intParam(p, 'limit', 100, 'invalid_limit')
  if (limit < 1 || limit > 1000) slackError('invalid_limit')
  const cursor = cursorParam(p, 'invalid_cursor')
  const actor = principal(u)
  const userParam = pget(p, 'user')
  const target = (userParam !== null ? userParam : actor) as string
  const teamId = envTeamId(u, undefined, target)
  let channels = ops.listUserChannels(u, target, teamId, cursor, limit + 1)
  const hasMore = channels.length > limit
  if (hasMore) channels = channels.slice(0, limit)
  const data = channels.map((ch) => {
    const s = serializeConversation(u, ch, { actorId: target, teamId, flavor: 'list', includeNumMembers: false })
    delete s.is_member
    delete s.num_members
    return s
  })
  return { ok: true, channels: data, response_metadata: { next_cursor: hasMore ? encodeCursor(cursor + limit) : '' } }
}

// --- Search ---

const HL_START = ''
const HL_END = ''

/** Python's `shlex.split(s)`: POSIX words, quotes and backslashes; a ValueError for an open quote. */
export function shlexSplit(s: string): string[] {
  const out: string[] = []
  let word: string | null = null
  let i = 0
  const ws = (c: string) => ' \t\r\n'.includes(c)
  while (i < s.length) {
    const c = s[i]!
    if (ws(c)) {
      if (word !== null) out.push(word)
      word = null
      i++
    } else if (c === '\\') {
      if (i + 1 >= s.length) throw new ValueErrorPy('No escaped character')
      word = (word ?? '') + s[i + 1]
      i += 2
    } else if (c === "'") {
      const end = s.indexOf("'", i + 1)
      if (end === -1) throw new ValueErrorPy('No closing quotation')
      word = (word ?? '') + s.slice(i + 1, end)
      i = end + 1
    } else if (c === '"') {
      let j = i + 1
      let acc = ''
      for (;;) {
        if (j >= s.length) throw new ValueErrorPy('No closing quotation')
        const d = s[j]!
        if (d === '"') break
        if (d === '\\' && j + 1 < s.length && '\\"'.includes(s[j + 1]!)) {
          acc += s[j + 1]
          j += 2
          continue
        }
        if (d === '\\' && j + 1 >= s.length) throw new ValueErrorPy('No escaped character')
        acc += d
        j++
      }
      word = (word ?? '') + acc
      i = j + 1
    } else {
      word = (word ?? '') + c
      i++
    }
  }
  if (word !== null) out.push(word)
  return out
}

interface Parsed {
  include: string[]
  any: string[][]
  exclude: string[]
  inFilters: string[]
  fromFilters: string[]
  before: string | null
  after: string | null
}

/** `_parse_query_filters(q)`. */
function parseQuery(q: string): Parsed {
  const p: Parsed = { include: [], any: [], exclude: [], inFilters: [], fromFilters: [], before: null, after: null }
  if (!q) return p
  let pending: string[] | null = null
  let expectOr = false
  let negate = false
  let last: string | null = null
  const flush = () => {
    if (pending !== null) {
      p.any.push(pending)
      pending = null
    }
  }
  for (const token of shlexSplit(q)) {
    if (!token) continue
    const up = token.toUpperCase()
    if (up === 'OR') {
      if (last !== 'include_term') throw new ValueErrorPy('malformed_or')
      if (pending === null) pending = [p.include.pop()!]
      expectOr = true
      last = null
      continue
    }
    if (up === 'NOT') {
      if (negate) throw new ValueErrorPy('double_not')
      negate = true
      last = null
      continue
    }
    if (token.startsWith('-') && token.length > 1) {
      if (expectOr) throw new ValueErrorPy('or_without_operand')
      p.exclude.push(token.slice(1))
      negate = false
      flush()
      last = 'exclude_term'
      continue
    }
    if (token.includes(':') && !token.startsWith(':')) {
      const at = token.indexOf(':')
      const prefix = token.slice(0, at).toLowerCase()
      const value = token.slice(at + 1)
      if (['in', 'from', 'before', 'after'].includes(prefix)) {
        if (expectOr) throw new ValueErrorPy('or_without_operand')
        if (!value) throw new ValueErrorPy('empty_filter')
        if (prefix === 'in') p.inFilters.push(value)
        else if (prefix === 'from') p.fromFilters.push(value)
        else if (prefix === 'before') p.before = value
        else p.after = value
        negate = false
        flush()
        last = 'filter'
        continue
      }
    }
    if (negate) {
      p.exclude.push(token)
      negate = false
      flush()
      last = 'exclude_term'
      continue
    }
    if (expectOr) {
      if (pending === null) throw new ValueErrorPy('or_without_group')
      ;(pending as string[]).push(token)
      expectOr = false
      last = 'include_term'
      continue
    }
    flush()
    p.include.push(token)
    last = 'include_term'
  }
  if (expectOr) throw new ValueErrorPy('or_trailing')
  if (negate) throw new ValueErrorPy('dangling_not')
  flush()
  return p
}

/** `_parse_time_filter(value)`. */
function parseTimeFilter(value: string): string {
  let c = strip(value)
  if (c.startsWith('"') && c.endsWith('"')) c = c.slice(1, -1)
  if (/^\d{10}(?:\.\d{1,6})?$/.test(c)) return fromTimestamp(Number(c))
  try {
    const p = fromIsoformat(c)
    return isoformat({ ...p, off: null })
  } catch (e) {
    if (!(e instanceof ValueErrorPy)) throw e
  }
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(c)
  if (m !== null && c.includes(c[4]!) && c[4] === c[4 + 1 + m[2]!.length]) {
    const y = Number(m[1])
    const mo = Number(m[2])
    const d = Number(m[3])
    const dt = new Date(Date.UTC(y, mo - 1, d))
    if (dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) return isoOfMs(dt.getTime())
  }
  throw new ValueErrorPy('invalid_time')
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ciContains = (text: unknown, term: string) => typeof text === 'string' && text.toLowerCase().includes(term.toLowerCase())
const countCi = (text: unknown, term: string) => (typeof text === 'string' && text ? (text.match(new RegExp(escapeRe(term), 'giu')) ?? []).length : 0)

function highlightText(text: string, terms: string[]): string {
  if (!text) return ''
  let out = text
  for (const t of [...new Set(terms.filter((x) => x))].sort((a, b) => [...b].length - [...a].length)) {
    out = out.replace(new RegExp(escapeRe(t), 'giu'), (m) => `${HL_START}${m}${HL_END}`)
  }
  return out
}

/** `_resolve_user_id(session, value)`. */
function resolveUserId(u: Unit, value: string): string | null {
  let c = strip(value)
  if (c.startsWith('<@') && c.endsWith('>')) c = c.slice(2, -1)
  if (c.startsWith('@')) c = c.slice(1)
  const user = get(u, 'users', c)
  if (user !== null) return user.user_id as string
  const l = c.toLowerCase()
  const byName = u.select('users', 'lower(username) = ?', [l], 'ORDER BY rowid LIMIT 1')[0]
  if (byName) return byName.user_id as string
  const byEmail = u.select('users', 'lower(email) = ?', [l], 'ORDER BY rowid LIMIT 1')[0]
  if (byEmail) return byEmail.user_id as string
  return null
}

function dmMembers(u: Unit, cache: Map<string, Set<string>>, ch: R, teamId: string): Set<string> {
  let m = cache.get(ch.channel_id as string)
  if (m === undefined) {
    try {
      m = new Set(ops.listMembersInChannel(u, ch.channel_id as string, teamId).map((x) => x.user_id as string))
    } catch (e) {
      if (e instanceof DbError) throw e
      m = new Set()
    }
    cache.set(ch.channel_id as string, m)
  }
  return m
}

function resolveChannelFilter(u: Unit, raw: string, channels: R[], ids: Set<string>, cache: Map<string, Set<string>>, actor: string, teamId: string): Set<string> {
  let value = strip(raw)
  if (!value) return new Set()
  if (value.startsWith('<#') && value.endsWith('>')) {
    let inner = value.slice(2, -1)
    if (inner.includes('|')) inner = inner.split('|')[0]!
    value = inner
  }
  if (value.startsWith('#')) value = value.slice(1)
  const resolved = new Set<string>()
  if (ids.has(value)) resolved.add(value)
  const lowered = value.toLowerCase()
  for (const ch of channels) if (String(ch.channel_name).toLowerCase() === lowered) resolved.add(ch.channel_id as string)
  const userId = resolveUserId(u, raw) ?? resolveUserId(u, value)
  if (userId) {
    for (const ch of channels) {
      if (!ch.is_dm) continue
      const members = dmMembers(u, cache, ch, teamId)
      if (members.has(actor) && members.has(userId)) resolved.add(ch.channel_id as string)
    }
  }
  return resolved
}

function searchMessages({ u }: Req, p: Params): R {
  const qRaw = truthy(pget(p, 'query')) ? pget(p, 'query') : truthy(pget(p, 'q')) ? pget(p, 'q') : ''
  const queryStr = strip(asStr(qRaw, 'strip'))
  if (!queryStr) slackError('No query passed')
  const highlight = parseBool(pget(p, 'highlight'), false)
  const sort = asStr(truthy(pget(p, 'sort')) ? pget(p, 'sort') : 'score', 'lower').toLowerCase()
  const sortDir = asStr(truthy(pget(p, 'sort_dir')) ? pget(p, 'sort_dir') : 'desc', 'lower').toLowerCase()
  const countParam = pget(p, 'count')
  const pageParam = pget(p, 'page')
  const cursorP = pget(p, 'cursor')
  if (!['score', 'timestamp'].includes(sort) || !['asc', 'desc'].includes(sortDir)) slackError('invalid_arguments')
  let perPage = 20
  if (countParam !== null) {
    try {
      perPage = pyInt(countParam)
    } catch (e) {
      if (e instanceof ValueErrorPy || e instanceof TypeErrorPy) slackError('invalid_arguments')
      throw e
    }
    if (perPage < 1 || perPage > 100) slackError('invalid_arguments')
  }
  const actor = principal(u)
  const teamId = envTeamId(u, undefined, actor)
  let parsed: Parsed
  try {
    parsed = parseQuery(queryStr)
  } catch (e) {
    if (e instanceof ValueErrorPy) slackError('invalid_arguments')
    throw e
  }
  let start: number
  let pageNum: number
  if (cursorP !== null) {
    try {
      start = decodeCursor(cursorP)
    } catch (e) {
      if (e instanceof ValueErrorPy) slackError('invalid_arguments')
      throw e
    }
    pageNum = Math.floor(start / perPage) + 1
  } else {
    if (pageParam === null) pageNum = 1
    else {
      try {
        pageNum = pyInt(pageParam)
      } catch (e) {
        if (e instanceof ValueErrorPy || e instanceof TypeErrorPy) slackError('invalid_arguments')
        throw e
      }
    }
    if (pageNum < 1 || pageNum > 100) slackError('invalid_arguments')
    start = (pageNum - 1) * perPage
  }
  const channels = ops.listUserChannels(u, actor, teamId)
  const ids = new Set(channels.map((c) => c.channel_id as string))
  const cache = new Map<string, Set<string>>()
  for (const ch of channels) if (ch.is_dm) dmMembers(u, cache, ch, teamId)
  let scope = new Set(ids)
  if (parsed.inFilters.length > 0) {
    let scoped = new Set(ids)
    for (const raw of parsed.inFilters) {
      const r = resolveChannelFilter(u, raw, channels, ids, cache, actor, teamId)
      scoped = new Set([...scoped].filter((x) => r.has(x)))
    }
    scope = scoped
  }
  const fromIds = new Set<string>()
  for (const raw of parsed.fromFilters) {
    const uid = resolveUserId(u, raw)
    if (uid === null) {
      scope.clear()
      fromIds.clear()
      break
    }
    fromIds.add(uid)
  }
  let before: string | null = null
  let after: string | null = null
  try {
    before = parsed.before ? parseTimeFilter(parsed.before) : null
    after = parsed.after ? parseTimeFilter(parsed.after) : null
  } catch (e) {
    if (e instanceof ValueErrorPy) slackError('invalid_arguments')
    throw e
  }
  let order = 'ORDER BY m.rowid'
  if (sort === 'timestamp') {
    order =
      sortDir === 'asc'
        ? `ORDER BY ${ops.asc('m.created_at')}, m.message_id ASC`
        : `ORDER BY ${ops.desc('m.created_at')}, m.message_id DESC`
  }
  const rows = (
    u.db
      .prepare(`SELECT m.message_id AS id FROM messages m JOIN channels c ON c.channel_id = m.channel_id JOIN users s ON s.user_id = m.user_id ${order}`)
      .all() as { id: string }[]
  )
    .map((r) => u.get('messages', r.id) as R)
    .filter((m) => {
      if (!scope.has(m.channel_id as string)) return false
      if (!parsed.include.every((t) => ciContains(m.message_text, t))) return false
      for (const g of parsed.any) {
        const terms = g.filter((t) => t)
        if (terms.length > 0 && !terms.some((t) => ciContains(m.message_text, t))) return false
      }
      for (const t of parsed.exclude) if (m.message_text !== null && ciContains(m.message_text, t)) return false
      if (fromIds.size > 0 && !fromIds.has(m.user_id as string)) return false
      if (before !== null && !(m.created_at !== null && (m.created_at as string) < before)) return false
      if (after !== null && !(m.created_at !== null && (m.created_at as string) >= after)) return false
      return true
    })
  const seen = new Set<string>()
  const terms: string[] = []
  for (const t of [...parsed.include, ...parsed.any.flat()]) {
    if (!seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase())
      terms.push(t)
    }
  }
  let results = rows.map((m) => ({
    score: terms.length > 0 ? terms.reduce((n, t) => n + countCi(truthy(m.message_text) ? m.message_text : '', t), 0) : 1,
    msg: m,
  }))
  if (sort === 'score') {
    // A stable sort on (score, created_at or datetime.min), reversed as Python reverses.
    const k = (x: { score: number; msg: R }) => [x.score, (x.msg.created_at as string | null) ?? ''] as const
    const cmp = (a: (typeof results)[number], b: (typeof results)[number]) => {
      const [sa, ta] = k(a)
      const [sb, tb] = k(b)
      return sa !== sb ? sa - sb : ta < tb ? -1 : ta > tb ? 1 : 0
    }
    results = sortDir !== 'asc' ? results.sort((a, b) => cmp(b, a)) : results.sort(cmp)
  }
  const total = results.length
  const page = results.slice(start, start + perPage)
  const effective = cursorP === null ? pageNum : Math.floor(start / perPage) + 1
  const nextCursor = start + perPage < total ? encodeCursor(start + perPage) : ''
  const matches = page.map(({ msg }) => {
    const ch = u.get('channels', msg.channel_id) as R
    const user = u.get('users', msg.user_id) as R
    const text = truthy(msg.message_text) ? (msg.message_text as string) : ''
    const display = highlight && terms.length > 0 ? highlightText(text, terms) : text
    let channelName = ch.channel_name
    if (ch.is_dm) {
      const other = [...dmMembers(u, cache, ch, teamId)].find((x) => x !== actor)
      if (other) channelName = other
    }
    return {
      channel: {
        id: ch.channel_id,
        name: channelName,
        is_private: ch.is_private,
        is_mpim: ch.is_gc,
        is_ext_shared: false,
        is_org_shared: false,
        is_pending_ext_shared: false,
        is_shared: false,
        pending_shared: [],
      },
      iid: hexUuid(u),
      permalink: `https://example.slack.com/archives/${String(ch.channel_id)}/p${String(msg.message_id ?? '').replace(/\./g, '')}`,
      team: truthy(ch.team_id) ? ch.team_id : teamId || 'T00000000',
      text: display,
      ts: msg.message_id,
      type: 'message',
      user: msg.user_id,
      username: user.username,
    }
  })
  const pageCount = total ? Math.max(1, Math.ceil(total / perPage)) : 1
  const some = total > 0 && page.length > 0
  return {
    ok: true,
    query: queryStr,
    messages: {
      matches,
      pagination: {
        first: some ? start + 1 : 0,
        last: some ? start + page.length : 0,
        page: effective,
        page_count: pageCount,
        per_page: perPage,
        total_count: total,
      },
      paging: { count: perPage, page: effective, pages: pageCount, total },
      total,
      response_metadata: { next_cursor: nextCursor },
    },
  }
}

/** `str(uuid4())`, from the run's draws. */
function hexUuid(u: Unit): string {
  const h = u.uuidHex()
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

function searchAll(req: Req, p: Params): R {
  const data = searchMessages(req, p)
  const paging = ((data.messages as R).paging ?? {}) as R
  return {
    ...data,
    files: {
      matches: [],
      total: 0,
      pagination: { first: 0, last: 0, page: paging.page ?? 1, page_count: 0, per_page: paging.count ?? 20, total_count: 0 },
      paging: { count: paging.count ?? 20, page: paging.page ?? 1, pages: 1, total: 0 },
    },
    posts: { matches: [], total: 0 },
  }
}

export const HANDLERS: Record<string, Handler> = {
  'auth.test': authTest,
  'chat.postMessage': chatPostMessage,
  'chat.update': chatUpdate,
  'chat.delete': chatDelete,
  'conversations.create': conversationsCreate,
  'conversations.list': conversationsList,
  'conversations.history': conversationsHistory,
  'conversations.replies': conversationsReplies,
  'conversations.info': conversationsInfo,
  'conversations.join': conversationsJoin,
  'conversations.invite': conversationsInvite,
  'conversations.open': conversationsOpen,
  'conversations.archive': archiveLike(false),
  'conversations.unarchive': archiveLike(true),
  'conversations.rename': conversationsRename,
  'conversations.setTopic': conversationsSetTopic,
  'conversations.kick': conversationsKick,
  'conversations.leave': conversationsLeave,
  'conversations.members': conversationsMembers,
  'reactions.add': reactionsAdd,
  'reactions.remove': reactionsRemove,
  'reactions.get': reactionsGet,
  'users.info': usersInfo,
  'users.list': usersList,
  'users.conversations': usersConversations,
  'search.messages': searchMessages,
  'search.all': searchAll,
}

export { SlackAPIError, jsonBody }
