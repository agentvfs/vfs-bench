/**
 * Upstream's Box operations (backend/src/services/box/database/operations.py)
 * and errors (utils/errors.py, utils/ids.py), statement for statement over
 * the request's unit of work.
 */
import { contains, eq, isDict, str as pyStr, truthy } from '../automationbench/py.ts'
import { Internal, blobOf, type Row, type Unit } from '../agentdiff/store.ts'

type R = Row & Record<string, any>

export const ROOT_FOLDER_ID = '0'

// --- Errors ---

const STATUS: Record<string, number> = {
  created: 201,
  accepted: 202,
  no_content: 204,
  not_modified: 304,
  redirect: 302,
  bad_request: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  method_not_allowed: 405,
  conflict: 409,
  precondition_failed: 412,
  too_many_requests: 429,
  internal_server_error: 500,
  unavailable: 503,
  item_name_invalid: 400,
  item_name_too_long: 400,
  insufficient_scope: 403,
  access_denied_insufficient_permissions: 403,
  storage_limit_exceeded: 403,
  cyclical_folder_structure: 400,
  name_temporarily_reserved: 409,
  operation_blocked_temporary: 503,
}

/** `generate_request_id()`: `uuid.uuid4().hex[:12]`. */
export const requestId = (u: Unit) => u.uuidHex().slice(0, 12)

export class BoxAPIError extends Error {
  readonly code: string
  readonly status: number
  readonly contextInfo: R | null
  readonly requestId: string

  constructor(u: Unit, code: string, message: string, status?: number, contextInfo?: R | null) {
    super(message)
    this.code = code
    this.status = status ?? STATUS[code] ?? 500
    this.contextInfo = contextInfo ?? null
    this.requestId = requestId(u)
  }

  /** `to_response()`: `box_error_response(...)`. */
  response(): R {
    const out: R = {
      type: 'error',
      status: this.status || STATUS[this.code] || 500,
      code: this.code,
      message: this.message,
      request_id: this.requestId,
    }
    if (truthy(this.contextInfo)) out.context_info = this.contextInfo
    out.help_url = 'https://developer.box.com/guides/api-calls/permissions-and-errors/common-errors/'
    return out
  }
}

export const notFound = (u: Unit, type: string, id: unknown) =>
  new BoxAPIError(u, 'not_found', `Not Found - The ${type} with ID '${String(id)}' was not found.`)
export const badRequest = (u: Unit, message: string) => new BoxAPIError(u, 'bad_request', message)
export const conflict = (u: Unit, message: string, conflicts?: unknown) =>
  new BoxAPIError(u, 'conflict', message, undefined, truthy(conflicts) ? { conflicts } : null)

// --- ids ---

const numericId = (u: Unit, length: number) => String(u.randint(10 ** (length - 1), 10 ** length - 1))
export const ids = {
  folder: (u: Unit) => numericId(u, 12),
  file: (u: Unit) => numericId(u, 13),
  fileVersion: (u: Unit) => numericId(u, 13),
  comment: (u: Unit) => numericId(u, 9),
  task: (u: Unit) => numericId(u, 11),
  hub: (u: Unit) => numericId(u, 12),
  collection: (u: Unit) => numericId(u, 6),
  etag: (u: Unit) => String(u.randint(0, 99)),
  sequence: (u: Unit) => String(u.randint(0, 999)),
}

// --- Helpers ---

/** `_compute_folder_path(parent)`. */
function folderPath(parent: R): string {
  if (parent.path === null) return '/'
  return `${String(parent.path)}${String(parent.id)}/`
}

/** `_prefetch_ancestor_folders(session, items)`. */
export function prefetchAncestors(u: Unit, items: R[]): Map<string, R> {
  const all = new Set<string>()
  for (const item of items) {
    const path = item.path as string | null
    if (path && path !== '/') {
      for (const seg of path.replace(/^\/+|\/+$/g, '').split('/')) if (seg) all.add(seg)
    }
  }
  if (all.size === 0) return new Map()
  const rows = u.db
    .prepare(`SELECT id, sequence_id, etag, name FROM box_folders WHERE id IN (${[...all].map(() => '?').join(', ')})`)
    .all(...all) as R[]
  return new Map(rows.map((r) => [r.id as string, { type: 'folder', id: r.id, sequence_id: r.sequence_id, etag: r.etag, name: r.name }]))
}

/** `_cascade_path_update(session, folder, old_path)`: two bulk UPDATEs. */
function cascadePath(u: Unit, folder: R, oldPath: string): void {
  const newPrefix = `${String(folder.path)}${String(folder.id)}/`
  const oldPrefix = `${oldPath}${String(folder.id)}/`
  if (oldPrefix === newPrefix) return
  // `path.startswith(old)`: Postgres' LIKE 'old%', with old's own % and _ escaped.
  const where = 'substr(path, 1, ?) = ?'
  const set = 'path = ? || substr(path, ?)'
  for (const table of ['box_folders', 'box_files']) {
    u.bulkUpdate(table, set, [newPrefix, [...oldPrefix].length + 1], where, [[...oldPrefix].length, oldPrefix], ['path'])
  }
}

const ALLOWED_SORT_FIELDS = new Set(['name', 'id', 'size', 'date', 'created_at', 'modified_at', 'content_created_at', 'content_modified_at'])
const SORT_FIELD_ALIASES: Record<string, string> = { date: 'modified_at' }
const ALLOWED_SORT_DIRECTIONS = new Set(['ASC', 'DESC'])
// Control chars, slashes, emojis.
const INVALID_NAME_PATTERN = /[\x00-\x1f/\\]|[\u{10000}-\u{10FFFF}]/u

/** `x in {...}` of a set, which refuses what it cannot hash. */
function inSet(set: string[], v: unknown): boolean {
  if (Array.isArray(v) || isDict(v)) throw new Internal('unhashable type')
  return contains(set, v)
}

/**
 * A value compared with a string column: psycopg2 sends a str or None as
 * Postgres compares them (None as IS NULL); a number, bool or dict
 * Postgres refuses to compare with text.
 */
function asKey(v: unknown): string | null {
  if (v === null || typeof v === 'string') return v
  throw new Internal('operator does not exist: character varying = integer')
}

/** Python's `str.upper()`, for a value that may not be a str. */
function upper(value: unknown): string {
  if (typeof value !== 'string') throw new Internal(`'${typeof value}' object has no attribute 'upper'`)
  return value.toUpperCase()
}

// --- Users ---

export function getUserById(u: Unit, id: string): R | null {
  return u.select('box_users', 'id = ?', [id], 'LIMIT 1')[0] ?? null
}

// --- Folders ---

export function getFolderById(
  u: Unit,
  id: unknown,
  opts: { loadChildren?: boolean; loadFiles?: boolean; eager?: boolean } = {},
): R | null {
  if (asKey(id) === null) return null
  const eager: string[] = []
  if (opts.eager) eager.push('parent', 'created_by', 'modified_by', 'owned_by')
  if (opts.loadChildren) eager.push('children')
  const rows = u.select('box_folders', 'id = ?', [id as string], 'LIMIT 1', eager)
  const f = rows[0] ?? null
  if (f !== null && opts.loadFiles) for (const file of u.rel<R[]>(f, 'files')) u.rel(file, 'versions')
  return f
}

function validateItemName(u: Unit, name: unknown): void {
  if (typeof name !== 'string') throw new Internal('expected string or bytes-like object')
  if (INVALID_NAME_PATTERN.test(name)) {
    throw new BoxAPIError(
      u,
      'item_name_invalid',
      'Names cannot contain non-printable ASCII, / or \\, names with trailing spaces, or . and ..',
      400,
    )
  }
}

export function createFolder(u: Unit, name: unknown, parentId: unknown, userId: string): R {
  validateItemName(u, name)
  const parent = getFolderById(u, parentId)
  if (!parent) throw notFound(u, 'folder', parentId)
  const existing = u.select('box_folders', 'parent_id IS ? AND name IS ?', [asKey(parentId), asKey(name)], 'LIMIT 1')[0]
  if (existing) {
    throw conflict(u, 'Item with the same name already exists', [
      { type: 'folder', id: existing.id, sequence_id: existing.sequence_id, etag: existing.etag, name: existing.name },
    ])
  }
  const folder = u.add('box_folders', {
    id: ids.folder(u),
    name,
    description: null,
    parent_id: parentId,
    path: folderPath(parent),
    created_by_id: userId,
    owned_by_id: userId,
    modified_by_id: userId,
    etag: ids.etag(u),
    sequence_id: ids.sequence(u),
  })
  return getFolderById(u, folder.id, { eager: true }) ?? folder
}

/** `_is_descendant_of(session, folder_id, potential_ancestor_id)`. */
function isDescendantOf(u: Unit, folderId: unknown, ancestorId: string): boolean {
  let current: unknown = folderId
  const visited = new Set<unknown>()
  while (current !== null && current !== undefined) {
    if (visited.has(current)) break
    visited.add(current)
    if (current === ancestorId) return true
    const f = getFolderById(u, current)
    if (f === null) break
    current = f.parent_id
  }
  return false
}

/** The shared link a handler gives, with upstream's defaults filled in. */
function sharedLinkOf(u: Unit, given: unknown, downloadExt: string | null): unknown {
  if (given === null) return null
  if (!isDict(given)) throw new Internal("argument of type is not iterable")
  const sl = given as R
  if (!Object.hasOwn(sl, 'url')) {
    const token = u.uuidHex().slice(0, 32)
    sl.url = `https://app.box.com/s/${token}`
    sl.download_url = downloadExt === null ? null : `https://app.box.com/shared/static/${token}${downloadExt}`
    sl.vanity_url = null
  }
  if (!Object.hasOwn(sl, 'permissions')) sl.permissions = { can_download: true, can_preview: true, can_edit: false }
  if (!Object.hasOwn(sl, 'access')) sl.access = 'open'
  sl.effective_access = sl.access
  sl.effective_permission = 'can_download'
  if (!Object.hasOwn(sl, 'is_password_enabled')) sl.is_password_enabled = false
  if (!Object.hasOwn(sl, 'download_count')) sl.download_count = 0
  if (!Object.hasOwn(sl, 'preview_count')) sl.preview_count = 0
  return sl
}

export const UNSET = Symbol('UNSET')

export function updateFolder(
  u: Unit,
  folderId: string,
  a: { userId: string; name: unknown; description: unknown; parentId: unknown; tags: unknown; collections: unknown; sharedLink: unknown },
): R {
  const folder = getFolderById(u, folderId, { eager: true })
  if (!folder) throw notFound(u, 'folder', folderId)
  if (folderId === ROOT_FOLDER_ID && a.name !== null) throw badRequest(u, 'Cannot rename root folder')
  if (a.name !== null && !eq(a.name, folder.name)) {
    const existing = u.select('box_folders', 'parent_id IS ? AND name IS ? AND id != ?', [folder.parent_id as string, asKey(a.name), folderId], 'LIMIT 1')[0]
    if (existing) {
      throw new BoxAPIError(u, 'item_name_in_use', 'Item with the same name already exists', 409, {
        conflicts: [{ type: 'folder', id: existing.id, sequence_id: existing.sequence_id, etag: existing.etag, name: existing.name }],
      })
    }
    folder.name = a.name
  }
  if (a.description !== null) folder.description = a.description
  if (a.parentId !== null) {
    if (a.parentId === folderId) throw badRequest(u, 'Cannot move folder into itself')
    const newParent = getFolderById(u, a.parentId)
    if (!newParent) throw notFound(u, 'folder', a.parentId)
    if (isDescendantOf(u, a.parentId, folderId)) throw badRequest(u, 'Cannot move folder into its own descendant')
    const existing = u.select('box_folders', 'parent_id = ? AND name IS ? AND id != ?', [a.parentId as string, folder.name as string, folderId], 'LIMIT 1')[0]
    if (existing) throw conflict(u, 'Item with the same name already exists', [{ type: 'folder', id: existing.id, name: existing.name }])
    const oldPath = (folder.path as string | null) || '/'
    folder.parent_id = a.parentId
    u.setRel(folder, 'parent', newParent)
    folder.path = folderPath(newParent)
    cascadePath(u, folder, oldPath)
  }
  if (a.tags !== null) folder.tags = a.tags
  if (a.collections !== null) {
    const collectionIds: unknown[] = []
    for (const coll of iterate(a.collections)) {
      if (isDict(coll)) {
        const id = Object.hasOwn(coll, 'id') ? coll.id : null
        if (truthy(id)) collectionIds.push(id)
      } else if (typeof coll === 'string') collectionIds.push(coll)
    }
    folder.collections = collectionIds
  }
  if (a.sharedLink !== UNSET) folder.shared_link = sharedLinkOf(u, a.sharedLink, null)
  folder.modified_by_id = a.userId
  folder.modified_at = u.utcnow()
  folder.etag = ids.etag(u)
  u.flush()
  return folder
}

/** Python's `for x in value`: a list's items, a str's characters, a dict's keys. */
function iterate(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') return [...value]
  if (isDict(value)) return Object.keys(value)
  throw new Internal('object is not iterable')
}

export function deleteFolder(u: Unit, folderId: string): void {
  if (folderId === ROOT_FOLDER_ID) throw badRequest(u, 'Cannot delete root folder')
  const folder = getFolderById(u, folderId)
  if (!folder) throw notFound(u, 'folder', folderId)
  folder.item_status = 'trashed'
  folder.trashed_at = u.utcnow()
  u.flush()
}

/** Postgres' order for ORDER BY on a column: NULLs last ascending, first descending. */
function orderBy(column: string, desc: boolean): string {
  return desc ? `ORDER BY "${column}" IS NULL DESC, "${column}" DESC, rowid` : `ORDER BY "${column}" IS NULL, "${column}", rowid`
}

export function listFolderItems(
  u: Unit,
  folderId: string,
  a: { offset: number; limit: number; sortBy: unknown; sortDirection: unknown },
): R {
  if (a.limit < 0) throw badRequest(u, "Invalid value for 'limit'. Must be non-negative.")
  if (a.offset < 0) throw badRequest(u, "Invalid value for 'offset'. Must be non-negative.")
  if (!ALLOWED_SORT_DIRECTIONS.has(upper(a.sortDirection))) {
    throw badRequest(u, `Invalid value for 'direction'. Must be one of: ${[...ALLOWED_SORT_DIRECTIONS].sort().join(', ')}`)
  }
  if (typeof a.sortBy !== 'string' || !ALLOWED_SORT_FIELDS.has(a.sortBy)) {
    throw badRequest(u, `Invalid sort field '${String(a.sortBy)}'. Allowed: ${[...ALLOWED_SORT_FIELDS].sort().join(', ')}`)
  }
  const actual = SORT_FIELD_ALIASES[a.sortBy] ?? a.sortBy
  const folder = getFolderById(u, folderId)
  if (!folder) throw notFound(u, 'folder', folderId)
  const foldersCount = u.count('box_folders', "parent_id = ? AND item_status = 'active'", [folderId])
  const filesCount = u.count('box_files', "parent_id = ? AND item_status = 'active'", [folderId])
  const totalCount = foldersCount + filesCount
  if (a.offset > 0 && a.offset >= totalCount) {
    throw new BoxAPIError(u, 'bad_request', 'Bad Request', undefined, {
      errors: [{ reason: 'invalid_parameter', name: 'offset', message: `Invalid value '${a.offset}'.` }],
    })
  }
  const desc = upper(a.sortDirection) === 'DESC'
  const entries: R[] = []
  let remainingOffset = a.offset
  let remainingLimit = a.limit
  if (remainingOffset < foldersCount && remainingLimit > 0) {
    const take = Math.min(remainingLimit, foldersCount - remainingOffset)
    const folders = u.select(
      'box_folders',
      "parent_id = ? AND item_status = 'active'",
      [folderId],
      `${orderBy(actual, desc)} LIMIT ${take} OFFSET ${remainingOffset}`,
    )
    entries.push(...folders.map((f) => ({ type: 'folder', id: f.id, sequence_id: f.sequence_id, etag: f.etag, name: f.name })))
    remainingLimit -= folders.length
    remainingOffset = 0
  } else {
    remainingOffset -= foldersCount
  }
  if (remainingLimit > 0) {
    const skip = Math.max(0, remainingOffset)
    const files = u.select(
      'box_files',
      "parent_id = ? AND item_status = 'active'",
      [folderId],
      `${orderBy(actual, desc)} LIMIT ${remainingLimit} OFFSET ${skip}`,
      ['versions'],
    )
    entries.push(...files.map((f) => fileMiniOf(u, f)))
  }
  return {
    total_count: totalCount,
    entries,
    offset: a.offset,
    limit: a.limit,
    order: [{ by: a.sortBy, direction: a.sortDirection }],
  }
}

let fileMiniOf: (u: Unit, f: R) => R = () => {
  throw new Error('models not wired')
}
export function wireModels(mini: (u: Unit, f: R) => R): void {
  fileMiniOf = mini
}

// --- Files ---

export function getFileById(u: Unit, id: unknown, opts: { loadVersions?: boolean; eager?: boolean } = {}): R | null {
  if (asKey(id) === null) return null
  const eager: string[] = []
  if (opts.eager) eager.push('parent', 'created_by', 'modified_by', 'owned_by', 'versions')
  else if (opts.loadVersions) eager.push('versions')
  return u.select('box_files', 'id = ?', [id as string], 'LIMIT 1', eager)[0] ?? null
}

function sha1Hex(content: Buffer): string {
  return createHashSync('sha1').update(content).digest('hex')
}

import { createHash as createHashSync } from 'node:crypto'

export function createFile(
  u: Unit,
  a: { name: unknown; parentId: unknown; userId: string; content: Buffer; contentType: string | null },
): R {
  const parent = getFolderById(u, a.parentId)
  if (!parent) throw notFound(u, 'folder', a.parentId)
  const existing = u.select('box_files', 'parent_id IS ? AND name IS ?', [asKey(a.parentId), asKey(a.name)], 'LIMIT 1')[0]
  if (existing) {
    throw conflict(u, 'Item with the same name already exists', {
      type: 'file',
      id: existing.id,
      file_version: { type: 'file_version', id: existing.file_version_id, sha1: existing.sha_1 },
      sequence_id: existing.sequence_id,
      etag: existing.etag,
      sha1: existing.sha_1,
      name: existing.name,
    })
  }
  const sha1 = sha1Hex(a.content)
  let extension = ''
  if (truthy(a.name) && typeof a.name === 'string' && a.name.includes('.')) extension = a.name.slice(a.name.lastIndexOf('.') + 1)
  const file = u.add('box_files', {
    id: ids.file(u),
    name: a.name,
    description: null,
    size: a.content.length,
    parent_id: a.parentId,
    path: folderPath(parent),
    created_by_id: a.userId,
    owned_by_id: a.userId,
    modified_by_id: a.userId,
    sha_1: sha1,
    etag: ids.etag(u),
    sequence_id: ids.sequence(u),
    content_created_at: u.utcnow(),
    content_modified_at: u.utcnow(),
    version_number: '1',
    comment_count: 0,
    extension,
  })
  const version = createFileVersion(u, file, a.content, a.userId, 1, a.contentType)
  file.file_version_id = version.id
  u.flush()
  return getFileById(u, file.id, { eager: true }) ?? file
}

export function updateFile(
  u: Unit,
  fileId: string,
  a: { userId: string; name: unknown; description: unknown; parentId: unknown; tags: unknown; sharedLink: unknown; lock: unknown; ifMatch: string | null },
): R {
  const file = getFileById(u, fileId, { eager: true })
  if (!file) throw notFound(u, 'file', fileId)
  if (a.ifMatch !== null && file.etag !== a.ifMatch) {
    throw new BoxAPIError(u, 'precondition_failed', 'The file has been modified since your last request', 412)
  }
  if (a.name !== null && !eq(a.name, file.name)) {
    const existing = u.select('box_files', 'parent_id IS ? AND name IS ? AND id != ?', [file.parent_id as string, asKey(a.name), fileId], 'LIMIT 1')[0]
    if (existing) throw conflict(u, 'Item with the same name already exists', [{ type: 'file', id: existing.id, name: existing.name }])
    file.name = a.name
    if (truthy(a.name) && typeof a.name === 'string' && a.name.includes('.')) file.extension = a.name.slice(a.name.lastIndexOf('.') + 1)
    else if (typeof a.name === 'string' || !truthy(a.name)) file.extension = ''
    else throw new Internal("argument of type is not iterable")
  }
  if (a.description !== null) file.description = a.description
  if (a.parentId !== null) {
    const newParent = getFolderById(u, a.parentId)
    if (!newParent) throw notFound(u, 'folder', a.parentId)
    const existing = u.select('box_files', 'parent_id = ? AND name IS ? AND id != ?', [a.parentId as string, file.name as string, fileId], 'LIMIT 1')[0]
    if (existing) throw conflict(u, 'Item with the same name already exists', [{ type: 'file', id: existing.id, name: existing.name }])
    file.parent_id = a.parentId
    u.setRel(file, 'parent', newParent)
    file.path = folderPath(newParent)
  }
  if (a.tags !== null) file.tags = a.tags
  if (a.sharedLink !== UNSET) {
    const ext = file.extension ? `.${String(file.extension)}` : ''
    file.shared_link = sharedLinkOf(u, a.sharedLink, ext)
  }
  if (a.lock !== UNSET) file.lock = a.lock
  file.modified_by_id = a.userId
  file.modified_at = u.utcnow()
  file.etag = ids.etag(u)
  u.flush()
  return file
}

export function deleteFile(u: Unit, fileId: string): void {
  const file = getFileById(u, fileId)
  if (!file) throw notFound(u, 'file', fileId)
  file.item_status = 'trashed'
  file.trashed_at = u.utcnow()
  u.flush()
}

export function uploadFileVersion(
  u: Unit,
  fileId: string,
  a: { content: Buffer; userId: string; contentType: string | null; name: unknown; ifMatch: string | null },
): R {
  const file = getFileById(u, fileId, { eager: true })
  if (!file) throw notFound(u, 'file', fileId)
  if (a.ifMatch !== null && file.etag !== a.ifMatch) {
    throw new BoxAPIError(u, 'precondition_failed', 'The file has been modified since your last request', 412)
  }
  const sha1 = sha1Hex(a.content)
  let next = 1
  const versions = u.rel<R[]>(file, 'versions')
  if (versions.length > 0) next = Math.max(...versions.map((v) => v.version_number as number)) + 1
  const version = createFileVersion(u, file, a.content, a.userId, next, a.contentType)
  file.size = a.content.length
  file.sha_1 = sha1
  file.file_version_id = version.id
  file.version_number = String(next)
  file.modified_by_id = a.userId
  file.modified_at = u.utcnow()
  file.content_modified_at = u.utcnow()
  file.etag = ids.etag(u)
  if (a.name !== null) {
    file.name = a.name
    if (truthy(a.name) && typeof a.name === 'string' && a.name.includes('.')) file.extension = a.name.slice(a.name.lastIndexOf('.') + 1)
    else file.extension = ''
  }
  u.flush()
  return file
}

function createFileVersion(u: Unit, file: R, content: Buffer, userId: string, versionNumber: number, contentType: string | null): R {
  const sha1 = sha1Hex(content)
  const versionId = ids.fileVersion(u)
  const version = u.add('box_file_versions', {
    id: versionId,
    file_id: file.id,
    version_number: versionNumber,
    sha_1: sha1,
    size: content.length,
    name: file.name,
    modified_by_id: userId,
  })
  u.add('box_file_contents', { id: versionId, version_id: versionId, content, content_type: contentType })
  return version
}

/** A content row's bytes, its own or the seed's file. */
export function contentBytes(u: Unit, content: R): Buffer {
  const bytes = blobOf(u, 'box_file_contents', content.id as string, content.content)
  if (bytes === null) throw new Internal('a content row without bytes')
  return bytes
}

export function getFileContent(u: Unit, fileId: string, version: string | null): { version: R; content: R } {
  const file = getFileById(u, fileId, { loadVersions: true })
  if (!file) throw notFound(u, 'file', fileId)
  const versions = u.rel<R[]>(file, 'versions')
  if (versions.length === 0) throw notFound(u, 'file_version', fileId)
  let target: R | undefined
  if (truthy(version)) {
    target = versions.find((v) => v.id === version)
    if (!target) throw notFound(u, 'file_version', version)
  } else target = versions[0]!
  const content = u.select('box_file_contents', 'version_id = ?', [target.id as string], 'LIMIT 1')[0]
  if (!content) throw notFound(u, 'file_content', fileId)
  return { version: target, content }
}

// --- Comments ---

export function getCommentById(u: Unit, id: string): R | null {
  return u.select('box_comments', 'id = ?', [id], 'LIMIT 1')[0] ?? null
}

export function listFileComments(u: Unit, fileId: string, offset: number, limit: number): { total: number; comments: R[] } {
  const file = getFileById(u, fileId)
  if (!file) throw notFound(u, 'file', fileId)
  const total = u.count('box_comments', 'file_id = ?', [fileId])
  const comments = u.select('box_comments', 'file_id = ?', [fileId], `${orderBy('created_at', true)} ${limitOffset(limit, offset)}`, ['created_by'])
  return { total, comments }
}

/** Postgres' LIMIT and OFFSET, which refuse a negative. */
function limitOffset(limit: number, offset: number): string {
  if (limit < 0) throw new Internal('LIMIT must not be negative')
  if (offset < 0) throw new Internal('OFFSET must not be negative')
  return `LIMIT ${limit} OFFSET ${offset}`
}

export function createComment(u: Unit, a: { itemId: unknown; itemType: string; message: unknown; userId: string; taggedMessage: unknown }): R {
  let isReply = false
  let fileId: unknown
  if (a.itemType === 'file') {
    const file = getFileById(u, a.itemId)
    if (!file) throw notFound(u, 'file', a.itemId)
    fileId = a.itemId
  } else if (a.itemType === 'comment') {
    const parent = asKey(a.itemId) === null ? null : getCommentById(u, a.itemId as string)
    if (!parent) throw notFound(u, 'comment', a.itemId)
    fileId = parent.file_id
    isReply = true
  } else {
    throw badRequest(u, `Invalid item_type: ${a.itemType}. Must be 'file' or 'comment'.`)
  }
  const comment = u.add('box_comments', {
    id: ids.comment(u),
    message: a.message,
    tagged_message: a.taggedMessage,
    file_id: fileId,
    item_id: a.itemId,
    item_type: a.itemType,
    is_reply_comment: isReply,
    created_by_id: a.userId,
  })
  return u.select('box_comments', 'id = ?', [comment.id as string], 'LIMIT 1', ['created_by'])[0] ?? comment
}

export function updateComment(u: Unit, commentId: string, message: unknown): R {
  const comment = getCommentById(u, commentId)
  if (!comment) throw notFound(u, 'comment', commentId)
  if (message !== null) {
    comment.message = message
    comment.modified_at = u.utcnow()
  }
  u.flush()
  return comment
}

export function deleteComment(u: Unit, commentId: string): void {
  const comment = getCommentById(u, commentId)
  if (!comment) throw notFound(u, 'comment', commentId)
  u.delete(comment)
}

// --- Tasks ---

const TASK_EAGER = ['assignments', 'created_by', 'item']

export function getTaskById(u: Unit, id: string): R | null {
  const t = u.select('box_tasks', 'id = ?', [id], 'LIMIT 1', TASK_EAGER)[0] ?? null
  if (t !== null) eagerTask(u, t)
  return t
}

/** The nested eager loads: each assignment's users and item, the item's versions. */
function eagerTask(u: Unit, t: R): void {
  for (const a of u.rel<R[]>(t, 'assignments')) {
    u.rel(a, 'assigned_to')
    u.rel(a, 'assigned_by')
    const item = u.rel<R | null>(a, 'item')
    if (item) u.rel(item, 'versions')
  }
  const item = u.rel<R | null>(t, 'item')
  if (item) u.rel(item, 'versions')
}

export function listFileTasks(u: Unit, fileId: string): { total: number; tasks: R[] } {
  const file = getFileById(u, fileId)
  if (!file) throw notFound(u, 'file', fileId)
  const total = u.count('box_tasks', 'item_id = ?', [fileId])
  const tasks = u.select('box_tasks', 'item_id = ?', [fileId], `${orderBy('created_at', true)} LIMIT 100 OFFSET 0`, TASK_EAGER)
  for (const t of tasks) eagerTask(u, t)
  return { total, tasks }
}

export function createTask(
  u: Unit,
  a: { fileId: unknown; userId: string; message: unknown; action: unknown; dueAt: string | null; completionRule: unknown },
): R {
  const actions = ['review', 'complete']
  if (!inSet(actions, a.action)) throw badRequest(u, `Invalid action '${pyStr(a.action)}'. Must be one of: ${[...actions].sort().join(', ')}`)
  const rules = ['all_assignees', 'any_assignee']
  if (!inSet(rules, a.completionRule)) {
    throw badRequest(u, `Invalid completion_rule '${pyStr(a.completionRule)}'. Must be one of: ${[...rules].sort().join(', ')}`)
  }
  const file = getFileById(u, a.fileId)
  if (!file) throw notFound(u, 'file', a.fileId)
  const task = u.add('box_tasks', {
    id: ids.task(u),
    message: a.message,
    action: a.action,
    completion_rule: a.completionRule,
    due_at: a.dueAt,
    item_id: a.fileId,
    item_type: 'file',
    created_by_id: a.userId,
  })
  const loaded = u.select('box_tasks', 'id = ?', [task.id as string], 'LIMIT 1', ['created_by', 'item', 'assignments'])[0] ?? task
  const item = u.rel<R | null>(loaded, 'item')
  if (item) u.rel(item, 'versions')
  return loaded
}

export function updateTask(u: Unit, taskId: string, a: { action: unknown; message: unknown; dueAt: string | null; completionRule: unknown }): R {
  const task = getTaskById(u, taskId)
  if (!task) throw notFound(u, 'task', taskId)
  if (a.action !== null) task.action = a.action
  if (a.message !== null) task.message = a.message
  if (a.dueAt !== null) task.due_at = a.dueAt
  if (a.completionRule !== null) task.completion_rule = a.completionRule
  u.flush()
  return task
}

export function deleteTask(u: Unit, taskId: string): void {
  const task = getTaskById(u, taskId)
  if (!task) throw notFound(u, 'task', taskId)
  u.delete(task)
}

// --- Hubs ---

export function getHubById(u: Unit, id: string): R | null {
  return u.select('box_hubs', 'id = ?', [id], 'LIMIT 1', ['created_by', 'updated_by'])[0] ?? null
}

export function listHubs(u: Unit, offset: number, limit: number): R[] {
  return u.select('box_hubs', '1', [], `${orderBy('created_at', true)} ${limitOffset(limit, offset)}`, ['created_by', 'updated_by'])
}

export function createHub(u: Unit, title: unknown, description: unknown, userId: string): R {
  const hub = u.add('box_hubs', { id: ids.hub(u), title, description, created_by_id: userId, updated_by_id: userId })
  return getHubById(u, hub.id as string) ?? hub
}

export function updateHub(u: Unit, hubId: string, a: { userId: string; title: unknown; description: unknown }): R {
  const hub = getHubById(u, hubId)
  if (!hub) throw notFound(u, 'hub', hubId)
  if (a.title !== null) hub.title = a.title
  if (a.description !== null) hub.description = a.description
  hub.updated_by_id = a.userId
  hub.updated_at = u.utcnow()
  u.flush()
  return hub
}

export function listHubItems(u: Unit, hubId: string, offset: number, limit: number): R[] {
  const hub = getHubById(u, hubId)
  if (!hub) throw notFound(u, 'hub', hubId)
  return u.select('box_hub_items', 'hub_id = ?', [hubId], `${orderBy('position', false)} ${limitOffset(limit, offset)}`)
}

export function addItemToHub(u: Unit, hubId: string, a: { itemId: unknown; itemType: unknown; userId: string }): R {
  const hub = getHubById(u, hubId)
  if (!hub) throw notFound(u, 'hub', hubId)
  u.rel(hub, 'items')
  let itemName: unknown = null
  if (a.itemType === 'file') {
    const file = getFileById(u, a.itemId)
    if (!file) throw notFound(u, 'file', a.itemId)
    itemName = file.name
  } else if (a.itemType === 'folder') {
    const folder = getFolderById(u, a.itemId)
    if (!folder) throw notFound(u, 'folder', a.itemId)
    itemName = folder.name
  }
  const existing = u.select('box_hub_items', 'hub_id = ? AND item_id IS ? AND item_type IS ?', [hubId, asKey(a.itemId), asKey(a.itemType)], 'LIMIT 1')[0]
  if (existing) throw conflict(u, `Item is already in hub '${hubId}'`)
  u.flush()
  const max = u.db.prepare('SELECT max(position) AS m FROM box_hub_items WHERE hub_id = ?').get(hubId) as { m: number | null }
  const position = truthy(max.m) ? Number(max.m) : 0
  return u.add('box_hub_items', {
    id: ids.hub(u),
    hub_id: hubId,
    item_id: a.itemId,
    item_type: a.itemType,
    item_name: itemName,
    position: position + 1,
    added_by_id: a.userId,
  })
}

// --- Search ---

/** Postgres' `ILIKE '%<query>%'`: the query's own % and _ are wildcards, \ escapes. */
export function ilikeContains(value: unknown, query: string): boolean {
  if (typeof value !== 'string') return false
  let re = ''
  for (let i = 0; i < query.length; i++) {
    const ch = query[i]!
    if (ch === '\\') {
      i++
      if (i < query.length) re += escapeRe(query[i]!)
      else throw new Internal('LIKE pattern must not end with escape character')
    } else if (ch === '%') re += '[\\s\\S]*'
    else if (ch === '_') re += '[\\s\\S]'
    else re += escapeRe(ch)
  }
  return new RegExp(re, 'iu').test(value) || new RegExp(re, 'u').test(value.toLowerCase()) || new RegExp(re.toLowerCase(), 'u').test(value.toLowerCase())
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function searchContent(
  u: Unit,
  a: { query: string; contentTypes: unknown[] | null; offset: number; limit: number },
  dicts: { file: (u: Unit, f: R, c: Map<string, R>) => R; folder: (u: Unit, f: R, c: Map<string, R>) => R },
): R {
  const types = a.contentTypes ?? ['file', 'folder']
  const all: { kind: 'file' | 'folder'; row: R }[] = []
  if (types.includes('file')) {
    const files = u
      .select('box_files', "item_status = 'active'", [], 'ORDER BY rowid')
      .filter((f) => ilikeContains(f.name, a.query) || ilikeContains(f.description, a.query))
    for (const f of files) for (const rel of ['parent', 'created_by', 'modified_by', 'owned_by', 'versions']) u.rel(f, rel)
    all.push(...files.map((row) => ({ kind: 'file' as const, row })))
  }
  if (types.includes('folder')) {
    const folders = u
      .select('box_folders', "item_status = 'active' AND id != '0'", [], 'ORDER BY rowid')
      .filter((f) => ilikeContains(f.name, a.query) || ilikeContains(f.description, a.query))
    for (const f of folders) for (const rel of ['parent', 'created_by', 'modified_by', 'owned_by']) u.rel(f, rel)
    all.push(...folders.map((row) => ({ kind: 'folder' as const, row })))
  }
  const cache = prefetchAncestors(
    u,
    all.map((x) => x.row),
  )
  const results = all.map((x) => (x.kind === 'file' ? dicts.file(u, x.row, cache) : dicts.folder(u, x.row, cache)))
  return { total_count: results.length, entries: pySlice(results, a.offset, a.offset + a.limit), offset: a.offset, limit: a.limit }
}

/** Python's `seq[start:end]`, negative bounds from the end. */
export function pySlice<T>(seq: T[], start: number, end: number): T[] {
  const n = seq.length
  const norm = (i: number) => (i < 0 ? Math.max(0, n + i) : Math.min(i, n))
  return seq.slice(norm(start), Math.max(norm(start), norm(end)))
}

// --- Collections ---

export function getOrCreateFavorites(u: Unit): R {
  const found = u.select('box_collections', "collection_type = 'favorites'")
  if (found.length > 1) throw new Internal('Multiple rows were found when one or none was required')
  if (found[0]) return found[0]
  return u.add('box_collections', { id: ids.collection(u), type: 'collection', name: 'Favorites', collection_type: 'favorites' })
}

export function getCollectionById(u: Unit, id: string): R | null {
  const found = u.select('box_collections', 'id = ?', [id])
  return found[0] ?? null
}

/** JSONB's `@>` of `[collection_id]` on a collections list. */
function inCollection(colls: unknown, id: string): boolean {
  return Array.isArray(colls) && colls.some((c) => c === id)
}

export function getCollectionItems(u: Unit, collectionId: string, offset: number, limit: number, mini: (u: Unit, f: R) => R): R {
  const collection = getCollectionById(u, collectionId)
  if (!collection) throw notFound(u, 'collection', collectionId)
  const entries: R[] = []
  const folders = u.select('box_folders', "item_status = 'active'", [], 'ORDER BY rowid').filter((f) => inCollection(f.collections, collectionId))
  entries.push(...folders.map((f) => ({ type: 'folder', id: f.id, sequence_id: f.sequence_id, etag: f.etag, name: f.name })))
  const files = u.select('box_files', "item_status = 'active'", [], 'ORDER BY rowid').filter((f) => inCollection(f.collections, collectionId))
  entries.push(...files.map((f) => mini(u, f)))
  return { total_count: entries.length, entries: pySlice(entries, offset, offset + limit), offset, limit }
}

/** `update_file_collections` and `update_folder_collections`. */
export function updateCollections(u: Unit, item: R, collections: unknown, userId: string): R {
  if (collections === null) item.collections = []
  else {
    const normalized: unknown[] = []
    for (const coll of iterate(collections)) {
      const id = isDict(coll) ? (Object.hasOwn(coll, 'id') ? coll.id : null) : coll
      if (truthy(id)) {
        if (typeof id !== 'string' || !getCollectionById(u, id)) throw notFound(u, 'collection', id)
        normalized.push(id)
      }
    }
    item.collections = normalized
  }
  item.modified_by_id = userId
  item.modified_at = u.utcnow()
  item.etag = ids.etag(u)
  item.sequence_id = String(pyInt(item.sequence_id || '0') + 1)
  u.flush()
  return item
}

/** Python's `int(text)` of a str: whitespace, a sign, underscores between digits. */
export function pyInt(text: unknown): number {
  if (typeof text === 'number' && Number.isInteger(text)) return text
  if (typeof text !== 'string') throw new Internal(`int() argument must be a string, not '${typeof text}'`)
  const m = /^\s*([+-]?)(\d+(?:_\d+)*)\s*$/u.exec(text)
  if (m === null) throw new Internal(`invalid literal for int() with base 10: '${text}'`)
  const n = Number(m[2]!.replace(/_/g, ''))
  return m[1] === '-' ? -n : n
}
