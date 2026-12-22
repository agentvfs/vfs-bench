/**
 * Upstream's Slack operations (backend/src/services/slack/database/
 * operations.py), statement for statement over the request's unit of work,
 * and the errors a handler raises.
 */
import { Internal, type Row, type Unit } from '../agentdiff/store.ts'

type R = Row & Record<string, any>

/** `SlackAPIError(detail, status_code, extra)`: `{"ok": false, "error": detail, **extra}`. */
export class SlackAPIError extends Error {
  readonly detail: string
  readonly status: number
  readonly extra: R

  constructor(detail: string, status = 200, extra: R = {}) {
    super(detail)
    this.detail = detail
    this.status = status
    this.extra = extra
  }
}

/** `_slack_error(code, http_status=..., extra=...)`, in upstream's default strict mode. */
export function slackError(code: string, opts: { http?: number; extra?: R } = {}): never {
  throw new SlackAPIError(code, opts.http ?? 200, opts.extra ?? {})
}

/**
 * A database error (a value Postgres refuses to compare): the transaction
 * is aborted, so the request's writes are rolled back at its commit; the
 * error itself goes on as any exception does (slack_endpoint's 500).
 */
export class DbError extends Internal {}

/** What a request carries besides its unit: a write Postgres refuses at commit. */
export interface Req {
  u: Unit
  /** Set when the commit's flush would fail on a foreign key. */
  commitFails: boolean
  /**
   * Set when a statement failed and the handler caught it: Postgres has
   * aborted the transaction, so the commit rolls it back, silently.
   */
  aborted?: boolean
}

/**
 * A value bound where upstream's column is a string: a str or None as
 * Postgres compares them; a number or a bool it refuses to compare with
 * text; anything else SQLAlchemy cannot bind.
 */
export function key(v: unknown): string | null {
  if (v === null || v === undefined || typeof v === 'string') return (v ?? null) as string | null
  if (typeof v === 'number' || typeof v === 'boolean') throw new DbError('operator does not exist: character varying = integer')
  throw new Internal('unhashable or unbindable value')
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

/** `_generate_slack_id(prefix)`: ten of A-Z0-9, from the run's draws. */
export function slackId(u: Unit, prefix: string): string {
  let out = prefix
  for (let i = 0; i < 10; i++) out += CHARS[u.randint(0, CHARS.length - 1)]
  return out
}

/** `session.get(Model, id)`, its id bound as upstream binds it. */
export const get = (u: Unit, table: string, id: unknown): R | null => {
  const k = key(id)
  return k === null ? null : (u.get(table, k) as R | null)
}

/** `session.get(Model, (a, b))`. */
export const get2 = (u: Unit, table: string, a: unknown, b: unknown): R | null => {
  const ka = key(a)
  const kb = key(b)
  return ka === null || kb === null ? null : (u.getKey(table, [ka, kb]) as R | null)
}

/**
 * A message's reactions, as `select(MessageReaction).where(message_id ==
 * ...)` returns them: Postgres answers by its primary key's index, so in
 * (user_id, reaction_type) order.
 */
export function getReactions(u: Unit, messageId: unknown): R[] {
  const msg = get(u, 'messages', messageId)
  if (msg === null) throw new Internal('Message not found')
  return u.select('message_reactions', 'message_id = ?', [key(messageId)], 'ORDER BY user_id, reaction_type') as R[]
}

/** `create_channel`: a unique (team, name), as the constraint has it, or name_taken after a rollback. */
export function createChannel(u: Unit, channelName: string, teamId: string): R {
  const team = get(u, 'teams', teamId)
  if (team === null) throw new Internal('Team not found')
  const channelId = slackId(u, 'C')
  if (u.count('channels', 'team_id = ? AND channel_name = ?', [teamId, channelName]) > 0) {
    // The INSERT's IntegrityError, then `session.rollback()` and
    // ValueError("name_taken"), which the handler answers as name_taken.
    u.rollbackAll()
    slackError('name_taken')
  }
  return u.add('channels', {
    channel_id: channelId,
    channel_name: channelName,
    team_id: teamId,
    is_private: false,
    is_dm: false,
    is_gc: false,
  }) as R
}

export function archiveChannel(u: Unit, channelId: string): void {
  const ch = get(u, 'channels', channelId)
  if (ch === null) throw new Internal('Channel not found')
  ch.is_archived = true
}

export function unarchiveChannel(u: Unit, channelId: string): void {
  const ch = get(u, 'channels', channelId)
  if (ch === null) throw new Internal('Channel not found')
  ch.is_archived = false
}

export function renameChannel(u: Unit, channelId: string, newName: unknown): R {
  const ch = get(u, 'channels', channelId)
  if (ch === null) throw new Internal('Channel not found')
  if (
    typeof newName === 'string' &&
    newName !== ch.channel_name &&
    u.count('channels', 'team_id IS ? AND channel_name = ? AND channel_id != ?', [ch.team_id as string, newName, channelId]) > 0
  ) {
    u.rollbackAll()
    slackError('name_taken')
  }
  ch.channel_name = newName
  u.flush()
  return ch
}

export function setChannelTopic(u: Unit, channelId: string, topic: unknown): void {
  const ch = get(u, 'channels', channelId)
  if (ch === null) throw new Internal('Channel not found')
  ch.topic_text = topic
}

export function inviteUserToChannel(u: Unit, channelId: string, userId: string): R {
  const ch = get(u, 'channels', channelId)
  const user = get(u, 'users', userId)
  if (ch === null) throw new Internal('Channel not found')
  if (user === null) throw new Internal('User not found')
  const existing = get2(u, 'channel_members', channelId, userId)
  if (existing) return existing
  return u.add('channel_members', { channel_id: channelId, user_id: userId }) as R
}

export function kickUserFromChannel(u: Unit, channelId: string, userId: unknown): void {
  const ch = get(u, 'channels', channelId)
  const user = get(u, 'users', userId)
  if (ch === null || user === null) throw new Internal('Channel or user not found')
  const member = get2(u, 'channel_members', channelId, userId)
  if (member === null) throw new Internal('Channel member not found')
  u.delete(member)
}

/** `time.time()` as upstream's message ids print it: seconds, then six digits. */
function messageTs(u: Unit): string {
  const iso = u.utcnow()
  const ms = Date.parse(`${iso}Z`)
  const secs = Math.floor(ms / 1000)
  const micros = (ms % 1000) * 1000
  return `${secs}.${String(micros).padStart(6, '0')}`
}

export function sendMessage(
  u: Unit,
  a: { channelId: string; userId: string; messageText: unknown; parentId: unknown; blocks: unknown },
): R {
  const user = get(u, 'users', a.userId)
  if (user === null) throw new Internal('User not found')
  if (a.parentId !== null && a.parentId !== undefined) {
    const parent = get(u, 'messages', a.parentId)
    if (parent === null || parent.channel_id !== a.channelId) throw new Internal('Parent message not found in this channel')
  }
  const messageId = messageTs(u)
  return u.add('messages', {
    message_id: messageId,
    channel_id: a.channelId,
    user_id: a.userId,
    message_text: a.messageText,
    parent_id: a.parentId ?? null,
    blocks: a.blocks,
  }) as R
}

export function addEmojiReaction(u: Unit, messageId: string, userId: string, reactionType: string): R {
  const msg = get(u, 'messages', messageId)
  if (msg === null) throw new Internal('Message not found')
  const user = get(u, 'users', userId)
  if (user === null) throw new Internal('User not found')
  const existing = u.select('message_reactions', 'message_id = ? AND user_id = ? AND reaction_type = ?', [messageId, userId, reactionType])
  if (existing.length > 1) throw new Internal('MultipleResultsFound')
  if (existing[0]) return existing[0] as R
  return u.add('message_reactions', { message_id: messageId, user_id: userId, reaction_type: reactionType }) as R
}

export function updateMessage(u: Unit, messageId: string, text: unknown, blocks: unknown): R {
  const msg = get(u, 'messages', messageId)
  if (msg === null) throw new Internal('Message not found')
  msg.message_text = text
  if (blocks !== null) msg.blocks = blocks
  return msg
}

/**
 * `delete_message`: the message and, by the relationships' cascade, its
 * edits and reactions. A reply's `parent_id` still names it, which the
 * commit's flush refuses (the foreign key), failing the request.
 */
export function deleteMessage(req: Req, messageId: string): void {
  const u = req.u
  const msg = get(u, 'messages', messageId)
  if (msg === null) throw new Internal('Message not found')
  if (u.count('messages', 'parent_id = ?', [messageId]) > 0) {
    req.commitFails = true
    return
  }
  for (const r of u.select('message_edits', 'message_id = ?', [messageId])) u.delete(r)
  for (const r of u.select('message_reactions', 'message_id = ?', [messageId])) u.delete(r)
  u.delete(msg)
}

export function getUser(u: Unit, userId: unknown): R {
  const user = get(u, 'users', userId)
  if (user === null) throw new Internal('User not found')
  return user
}

export function listUsers(u: Unit, teamId: string, offset: number, limit: number): R[] {
  const ids = u.db
    .prepare(
      'SELECT u.user_id AS id FROM users u JOIN user_teams t ON t.user_id = u.user_id WHERE t.team_id = ? ORDER BY u.username ASC, u.rowid LIMIT ? OFFSET ?',
    )
    .all(teamId, limit, offset) as { id: string }[]
  return ids.map((r) => u.get('users', r.id) as R)
}

export function joinChannel(u: Unit, channelId: string, userId: string): R {
  const ch = get(u, 'channels', channelId)
  const user = get(u, 'users', userId)
  if (ch === null || user === null) throw new Internal('Channel or user not found')
  const existing = get2(u, 'channel_members', channelId, userId)
  if (existing) return existing
  return u.add('channel_members', { channel_id: channelId, user_id: userId }) as R
}

export function leaveChannel(u: Unit, channelId: string, userId: string): void {
  const member = get2(u, 'channel_members', channelId, userId)
  if (member === null) throw new Internal('Not a channel member')
  u.delete(member)
}

/** A DM channel of the team both users are members of, in Postgres' order (the rows'). */
function findDm(u: Unit, a: string, b: string, teamId: string): R | null {
  return (
    (u.select(
      'channels',
      'is_dm = 1 AND team_id = ? AND EXISTS (SELECT 1 FROM channel_members m WHERE m.channel_id = channels.channel_id AND m.user_id = ?) ' +
        'AND EXISTS (SELECT 1 FROM channel_members m WHERE m.channel_id = channels.channel_id AND m.user_id = ?)',
      [teamId, a, b],
      'ORDER BY rowid LIMIT 1',
    )[0] as R | undefined) ?? null
  )
}

export function findOrCreateDmChannel(u: Unit, user1: string, user2: string, teamId: string): R {
  const [a, b] = user1 <= user2 ? [user1, user2] : [user2, user1]
  const dm = findDm(u, a, b, teamId)
  if (dm) return dm
  const channelId = slackId(u, 'D')
  const dmName = `dm-${a}-${b}`
  // The flush's IntegrityError, then the rollback and the query again,
  // which finds nothing, and the error goes on: a DM with oneself is two
  // members with one key; a second DM of the same pair is the same name.
  if (a === b || u.count('channels', 'team_id = ? AND channel_name = ?', [teamId, dmName]) > 0) {
    u.rollbackAll()
    const again = findDm(u, a, b, teamId)
    if (again === null) throw new DbError('IntegrityError')
    return again
  }
  const ch = u.add('channels', { channel_id: channelId, is_dm: true, is_private: true, team_id: teamId, channel_name: dmName }) as R
  u.add('channel_members', { channel_id: channelId, user_id: a })
  u.add('channel_members', { channel_id: channelId, user_id: b })
  return ch
}

/** `list_user_channels`: the team's channels the user is a member of, in Postgres' order. */
export function listUserChannels(u: Unit, userId: string, teamId: string, offset: number | null = null, limit: number | null = null): R[] {
  if (get(u, 'users', userId) === null) throw new Internal('User not found')
  if (get(u, 'teams', teamId) === null) throw new Internal('Team not found')
  if (get2(u, 'user_teams', userId, teamId) === null) throw new Internal('User is not a member of the team')
  let tail = 'ORDER BY rowid'
  if (limit !== null || offset !== null) tail += ` LIMIT ${limit ?? -1} OFFSET ${offset ?? 0}`
  return u.select(
    'channels',
    'team_id = ? AND channel_id IN (SELECT channel_id FROM channel_members WHERE user_id = ?)',
    [teamId, userId],
    tail,
  ) as R[]
}

export function listPublicChannels(u: Unit, teamId: string): R[] {
  if (get(u, 'teams', teamId) === null) throw new Internal('Team not found')
  return u.select('channels', 'team_id = ?', [teamId], 'ORDER BY rowid') as R[]
}

export function listMembersInChannel(u: Unit, channelId: string, teamId: string, offset: number | null = null, limit: number | null = null): R[] {
  const ch = get(u, 'channels', channelId)
  if (ch === null) throw new Internal('Channel not found')
  if (ch.team_id !== teamId) throw new Internal('Channel not in team')
  let tail = 'ORDER BY rowid'
  if (limit !== null || offset !== null) tail += ` LIMIT ${limit ?? -1} OFFSET ${offset ?? 0}`
  return u.select('channel_members', 'channel_id = ?', [channelId], tail) as R[]
}

/** Postgres' NULL placement: last ascending, first descending. */
export const asc = (col: string) => `${col} IS NULL, ${col}`
export const desc = (col: string) => `${col} IS NULL DESC, ${col} DESC`

/** A timestamp filter on `created_at`, inclusive or not. */
function timeFilter(oldest: string | null, latest: string | null, inclusive: boolean): { where: string; params: string[] } {
  let where = ''
  const params: string[] = []
  if (oldest !== null) {
    where += ` AND created_at ${inclusive ? '>=' : '>'} ?`
    params.push(oldest)
  }
  if (latest !== null) {
    where += ` AND created_at ${inclusive ? '<=' : '<'} ?`
    params.push(latest)
  }
  return { where, params }
}

function teamMember(u: Unit, channelId: string, userId: string, teamId: string): void {
  if (get(u, 'channels', channelId) === null) throw new Internal('Channel not found')
  if (get(u, 'teams', teamId) === null) throw new Internal('Team not found')
  if (get2(u, 'user_teams', userId, teamId) === null) throw new Internal('User is not a member of the team')
}

export function listChannelHistory(
  u: Unit,
  a: { channelId: string; userId: string; teamId: string; limit: number; offset: number; oldest: string | null; latest: string | null; inclusive: boolean },
): R[] {
  teamMember(u, a.channelId, a.userId, a.teamId)
  const f = timeFilter(a.oldest, a.latest, a.inclusive)
  return u.select(
    'messages',
    `channel_id = ?${f.where}`,
    [a.channelId, ...f.params],
    `ORDER BY CAST(message_id AS REAL) DESC, message_id DESC LIMIT ${a.limit} OFFSET ${a.offset}`,
  ) as R[]
}

export function listThreadMessages(
  u: Unit,
  a: {
    channelId: string
    userId: string
    teamId: string
    root: string
    limit: number
    offset: number
    oldest: string | null
    latest: string | null
    inclusive: boolean
  },
): R[] {
  teamMember(u, a.channelId, a.userId, a.teamId)
  const root = get(u, 'messages', a.root)
  if (root === null || root.channel_id !== a.channelId) throw new Internal('thread_not_found')
  const f = timeFilter(a.oldest, a.latest, a.inclusive)
  return u.select(
    'messages',
    `channel_id = ? AND (message_id = ? OR parent_id = ?)${f.where}`,
    [a.channelId, a.root, a.root, ...f.params],
    `ORDER BY ${asc('created_at')}, message_id ASC LIMIT ${a.limit} OFFSET ${a.offset}`,
  ) as R[]
}

export function countThreadReplies(u: Unit, channelId: string, root: string): number {
  return u.count('messages', 'channel_id = ? AND parent_id = ?', [channelId, root])
}
