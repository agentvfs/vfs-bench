/**
 * Upstream's Box routes (backend/src/services/box/api/routes.py), each
 * handler statement for statement, served at `/2.0/...` of the run as
 * upstream serves them at `/api/env/<env>/services/box/2.0/...`.
 *
 * Each request is one unit of work (`../agentdiff/store.ts`): committed when
 * the handler answers, a Box error included, as upstream's middleware
 * commits; rolled back on anything else the handler raises, which answers
 * the middleware's 500. A path the router does not know answers
 * Starlette's 404, a known path's other method its 405.
 */
import { route } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import type { Ctx, KitRoute, Reply } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { contains, isDict, str as pyStr, truthy } from '../automationbench/py.ts'
import { JSONDecodeError, jsonLoads } from '../automationbench/pyjson.ts'
import { Internal, JSON_TYPE, Unit, ValueErrorPy, blobOf, fromIsoformat, isoformat, jsonBody, type Row } from '../agentdiff/store.ts'
import type { BoxClient } from './config.ts'
import { SCHEMA } from './config.ts'
import * as m from './models.ts'
import * as ops from './ops.ts'
import { BoxAPIError, UNSET, pyInt, requestId } from './ops.ts'

type R = Row & Record<string, any>
type C = BoxClient

ops.wireModels(m.fileMini)

/** What a handler answers, before it is sent. */
interface Out {
  status: number
  body?: Buffer
  headers: Record<string, string>
}

const NO_CACHE = 'no-cache, no-store'

/** `_json_response(data, status_code)`. */
function json(u: Unit, data: unknown, status = 200, rid?: string): Out {
  return {
    status,
    body: jsonBody(data),
    headers: { 'Content-Type': JSON_TYPE, 'box-request-id': rid ?? requestId(u), 'cache-control': NO_CACHE },
  }
}

/** `_error_response(error)`. */
function errorOut(u: Unit, e: BoxAPIError): Out {
  return json(u, e.response(), e.status, e.requestId)
}

/** `_box_error(code, message, context_info=...)`: raise with the code's status. */
function boxError(u: Unit, code: string, message: string, contextInfo?: R): never {
  throw new BoxAPIError(u, code, message, undefined, contextInfo)
}

/** Starlette's `request.query_params.get(key)`: the last value given. */
function q(ctx: Ctx<C>, key: string): string | null {
  const all = ctx.query.getAll(key)
  return all.length === 0 ? null : all[all.length - 1]!
}

/** `int(request.query_params.get(key, default))`. */
function qInt(ctx: Ctx<C>, key: string, fallback: number): number {
  const v = q(ctx, key)
  return v === null ? fallback : pyInt(v)
}

function header(ctx: Ctx<C>, name: string): string | null {
  const v = ctx.headers[name]
  if (v === undefined) return null
  return Array.isArray(v) ? v.join(', ') : v
}

/** `_parse_fields(request)`. */
function parseFields(ctx: Ctx<C>): string[] | null {
  const p = q(ctx, 'fields')
  if (!p) return null
  return p
    .split(',')
    .map((f) => f.replace(/^\s+|\s+$/g, ''))
    .filter((f) => f)
}

/** `_filter_fields(data, fields)`. */
function filterFields(data: R, fields: string[] | null): R {
  if (!fields || fields.length === 0) return data
  const result: R = {}
  for (const bf of ['id', 'type', 'etag']) if (Object.hasOwn(data, bf)) result[bf] = data[bf]
  for (const f of fields) if (Object.hasOwn(data, f)) result[f] = data[f]
  return result
}

/** `_parse_json_body(request)`. */
function parseJson(u: Unit, ctx: Ctx<C>): unknown {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(ctx.body)
  } catch {
    throw new BoxAPIError(u, 'bad_request', "Invalid request body: 'utf-8' codec can't decode the body")
  }
  if (text.charCodeAt(0) === 0xfeff) {
    throw new BoxAPIError(u, 'bad_request', 'Could not parse JSON body: Unexpected UTF-8 BOM (decode using utf-8-sig)')
  }
  try {
    return jsonLoads(text)
  } catch (e) {
    if (e instanceof JSONDecodeError) {
      throw new BoxAPIError(u, 'bad_request', `Could not parse JSON body: ${e.message.replace(/: line \d+ column \d+ \(char \d+\)$/, '')}`)
    }
    throw e
  }
}

/** `d.get(key, fallback)` on what must be a dict, or Python's AttributeError. */
function get(d: unknown, key: string, fallback: unknown = null): unknown {
  if (!isDict(d)) throw new Internal(`'${typeName(d)}' object has no attribute 'get'`)
  return Object.hasOwn(d, key) ? d[key] : fallback
}

const typeName = (v: unknown) => (v === null ? 'NoneType' : Array.isArray(v) ? 'list' : typeof v === 'string' ? 'str' : typeof v)

/** `parent.get("id") if parent else None`. */
const idOf = (parent: unknown) => (truthy(parent) ? get(parent, 'id') : null)

function notFoundItem(u: Unit, prefix: string, id: string): never {
  boxError(u, 'not_found', 'Not Found', {
    errors: [
      {
        reason: 'invalid_parameter',
        name: 'item',
        message: `Invalid value '${prefix}_${id}'. 'item' with value '${prefix}_${id}' not found`,
      },
    ],
  })
}

/** The run's user: the environment's impersonated one (`_principal_user_id`). */
function principal(u: Unit): string {
  const id = u.env('impersonate_user_id')
  if (id !== null && id.trim() !== '') return id
  boxError(u, 'unauthorized', 'User not authenticated')
}

// --- Users, files ---

function getUserMe(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fields = parseFields(ctx)
  const user = ops.getUserById(u, userId)
  if (!user) boxError(u, 'not_found', 'User not found')
  return json(u, filterFields(m.userDict(user), fields))
}

function getFileById(u: Unit, ctx: Ctx<C>): Out {
  const fileId = ctx.params.file_id!
  const fields = parseFields(ctx)
  const ifNoneMatch = header(ctx, 'if-none-match')
  const file = ops.getFileById(u, fileId, { eager: true })
  if (!file) notFoundItem(u, 'f', fileId)
  if (ifNoneMatch && file.etag === ifNoneMatch) return { status: 304, headers: {} }
  return json(u, filterFields(m.fileDict(u, file), fields))
}

function updateFileById(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fileId = ctx.params.file_id!
  const fields = parseFields(ctx)
  const ifMatch = header(ctx, 'if-match')
  const body = parseJson(u, ctx)
  const file = ops.getFileById(u, fileId)
  if (!file) notFoundItem(u, 'f', fileId)
  if (ifMatch && file.etag !== ifMatch) {
    boxError(u, 'precondition_failed', 'The resource has been modified. Please retrieve the resource again and retry')
  }
  const name = get(body, 'name')
  const description = get(body, 'description')
  const parentId = idOf(get(body, 'parent'))
  const sharedLink = get(body, 'shared_link')
  const lock = get(body, 'lock')
  const tags = get(body, 'tags')
  const collections = get(body, 'collections')
  let updated = ops.updateFile(u, fileId, { userId, name, description, parentId, sharedLink, lock, tags, ifMatch })
  if (Object.hasOwn(body as R, 'collections')) {
    const f = ops.getFileById(u, fileId, { eager: true })
    if (!f) throw ops.notFound(u, 'file', fileId)
    updated = ops.updateCollections(u, f, collections, userId)
  }
  return json(u, filterFields(m.fileDict(u, updated), fields))
}

function deleteFileById(u: Unit, ctx: Ctx<C>): Out {
  const fileId = ctx.params.file_id!
  const ifMatch = header(ctx, 'if-match')
  if (ifMatch) {
    const file = ops.getFileById(u, fileId)
    if (file && file.etag !== ifMatch) {
      boxError(u, 'precondition_failed', 'The resource has been modified. Please retrieve the item again and retry.')
    }
  }
  ops.deleteFile(u, fileId)
  return { status: 204, headers: { 'box-request-id': requestId(u) } }
}

function downloadFile(u: Unit, ctx: Ctx<C>): Out {
  const fileId = ctx.params.file_id!
  const version = q(ctx, 'version')
  const file = ops.getFileById(u, fileId)
  if (!file) boxError(u, 'not_found', 'Could not find the specified resource')
  // `request.scope["path"].split("/files/")[0]`: the run's /2.0.
  const base = `${ctx.runPrefix}${ctx.url.pathname.split('/files/')[0]}`
  let location = `${base}/files/${fileId}/download`
  if (version) location += `?version=${version}`
  return { status: 302, headers: { 'box-request-id': requestId(u), 'cache-control': NO_CACHE, location } }
}

function downloadFileDirect(u: Unit, ctx: Ctx<C>): Out {
  const fileId = ctx.params.file_id!
  const version = q(ctx, 'version')
  const { content } = ops.getFileContent(u, fileId, version)
  const bytes = ops.contentBytes(u, content)
  const file = ops.getFileById(u, fileId)
  const filename = file ? file.name : 'download'
  let type = (content.content_type as string | null) || 'application/octet-stream'
  if (type.startsWith('text/') && !type.toLowerCase().includes('charset=')) type += '; charset=utf-8'
  return {
    status: 200,
    body: bytes,
    headers: {
      'Content-Type': type,
      'box-request-id': requestId(u),
      'content-disposition': `attachment; filename="${String(filename)}"`,
      'cache-control': NO_CACHE,
    },
  }
}

// --- Folders ---

function folderWithItems(u: Unit, id: string): R {
  const f = ops.getFolderById(u, id, { loadChildren: true, loadFiles: true, eager: true })
  if (f === null) throw new Internal('AssertionError')
  return m.folderDict(u, f, true)
}

function createFolder(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const name = get(body, 'name')
  const parent = get(body, 'parent', {})
  const parentId = get(parent, 'id')
  if (!truthy(name)) boxError(u, 'bad_request', "Missing required field: 'name'")
  if (!truthy(parentId)) boxError(u, 'bad_request', "Missing required field: 'parent.id'")
  const folder = ops.createFolder(u, name, parentId, userId)
  return json(u, filterFields(folderWithItems(u, folder.id as string), fields), 201)
}

function getFolderById(u: Unit, ctx: Ctx<C>): Out {
  const folderId = ctx.params.folder_id!
  const fields = parseFields(ctx)
  const ifNoneMatch = header(ctx, 'if-none-match')
  const folder = ops.getFolderById(u, folderId, { loadChildren: true, loadFiles: true, eager: true })
  if (!folder) notFoundItem(u, 'd', folderId)
  if (ifNoneMatch && folder.etag === ifNoneMatch) return { status: 304, headers: {} }
  return json(u, filterFields(m.folderDict(u, folder, true), fields))
}

function updateFolderById(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const folderId = ctx.params.folder_id!
  const fields = parseFields(ctx)
  const ifMatch = header(ctx, 'if-match')
  const body = parseJson(u, ctx)
  const folder = ops.getFolderById(u, folderId)
  if (!folder) boxError(u, 'not_found', 'Not Found')
  if (ifMatch && folder.etag !== ifMatch) {
    boxError(u, 'precondition_failed', 'The resource has been modified. Please retrieve the resource again and retry')
  }
  const name = get(body, 'name')
  const description = get(body, 'description')
  const parentId = idOf(get(body, 'parent'))
  const tags = get(body, 'tags')
  const collections = get(body, 'collections')
  const sharedLink = Object.hasOwn(body as R, 'shared_link') ? get(body, 'shared_link') : UNSET
  const updated = ops.updateFolder(u, folderId, { userId, name, description, parentId, tags, collections, sharedLink })
  return json(u, filterFields(folderWithItems(u, updated.id as string), fields))
}

function deleteFolderById(u: Unit, ctx: Ctx<C>): Out {
  const folderId = ctx.params.folder_id!
  const ifMatch = header(ctx, 'if-match')
  if (ifMatch) {
    const folder = ops.getFolderById(u, folderId)
    if (folder && folder.etag !== ifMatch) {
      boxError(u, 'precondition_failed', 'The resource has been modified. Please retrieve the item again and retry.')
    }
  }
  ops.deleteFolder(u, folderId)
  return { status: 204, headers: { 'box-request-id': requestId(u) } }
}

function listFolderItems(u: Unit, ctx: Ctx<C>): Out {
  const folderId = ctx.params.folder_id!
  const fields = parseFields(ctx)
  let limit = qInt(ctx, 'limit', 100)
  const offset = qInt(ctx, 'offset', 0)
  const sort = q(ctx, 'sort') ?? 'name'
  const direction = q(ctx, 'direction') ?? 'ASC'
  limit = Math.min(limit, 1000)
  const folder = ops.getFolderById(u, folderId)
  if (!folder && folderId !== '0') boxError(u, 'not_found', 'Not Found')
  const result = ops.listFolderItems(u, folderId, { limit, offset, sortBy: sort, sortDirection: direction })
  let entries = result.entries as R[]
  if (fields) entries = entries.map((e) => filterFields(e, fields))
  return json(u, {
    total_count: result.total_count,
    entries,
    offset: result.offset,
    limit: result.limit,
    order: [
      { by: 'type', direction: 'ASC' },
      { by: sort, direction },
    ],
  })
}

function searchContent(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const query = q(ctx, 'query')
  const itemType = q(ctx, 'type')
  let limit = qInt(ctx, 'limit', 30)
  const offset = qInt(ctx, 'offset', 0)
  if (!query) {
    boxError(u, 'bad_request', 'Bad Request', {
      errors: [{ reason: 'missing_parameter', name: 'to_search', message: "'to_search' is required" }],
    })
  }
  limit = Math.min(limit, 200)
  const result = ops.searchContent(
    u,
    { query, contentTypes: itemType ? [itemType] : null, limit, offset },
    { file: m.fileSearch, folder: m.folderSearch },
  )
  const entries = (result.entries as R[]).map((e) => (fields ? filterFields(e, fields) : e))
  return json(u, { total_count: result.total_count, entries, limit: result.limit, offset: result.offset, type: 'search_results_items' })
}

// --- Uploads ---

interface Part {
  name: string
  filename: string | null
  type: string | null
  data: Buffer
}

/** `await request.form()`: a multipart body's parts, by python-multipart's rules; another body has none. */
function form(ctx: Ctx<C>): Map<string, Part> {
  const out = new Map<string, Part>()
  const type = header(ctx, 'content-type') ?? ''
  const mt = /^\s*multipart\/form-data\s*;(.*)$/is.exec(type)
  if (mt === null) {
    if (/^\s*application\/x-www-form-urlencoded/i.test(type)) {
      for (const [k, v] of new URLSearchParams(ctx.body.toString('latin1'))) {
        out.set(k, { name: k, filename: null, type: null, data: Buffer.from(v, 'utf8') })
      }
    }
    return out
  }
  const b = /boundary="?([^";]+)"?/i.exec(mt[1]!)
  if (b === null) throw new Internal('Missing boundary in multipart.')
  const boundary = Buffer.from(`--${b[1]!}`)
  const body = ctx.body
  let at = body.indexOf(boundary)
  while (at !== -1) {
    let start = at + boundary.length
    if (body.subarray(start, start + 2).toString() === '--') break
    if (body.subarray(start, start + 2).toString() === '\r\n') start += 2
    const headEnd = body.indexOf('\r\n\r\n', start)
    if (headEnd === -1) break
    const next = body.indexOf(boundary, headEnd + 4)
    if (next === -1) break
    let end = next
    if (body.subarray(end - 2, end).toString() === '\r\n') end -= 2
    const head = body.subarray(start, headEnd).toString('utf8')
    const disposition = /content-disposition:([^\r\n]*)/i.exec(head)?.[1] ?? ''
    const name = /\bname="([^"]*)"/i.exec(disposition)?.[1] ?? /\bname=([^;\s]*)/i.exec(disposition)?.[1]
    const filename = /\bfilename="([^"]*)"/i.exec(disposition)?.[1] ?? /\bfilename=([^;\s]*)/i.exec(disposition)?.[1] ?? null
    const partType = /content-type:\s*([^\r\n]*)/i.exec(head)?.[1]?.trim() ?? null
    if (name !== undefined) out.set(name, { name, filename, type: partType, data: body.subarray(headEnd + 4, end) })
    at = next
  }
  return out
}

/** A form field's value as Starlette gives it: a str, or an UploadFile when the part names a file. */
const fieldText = (p: Part | undefined): string | null => (p === undefined ? null : p.data.toString('utf8'))

function attributesOf(u: Unit, p: Part): unknown {
  // A file part's `str()` is the UploadFile's repr, which is not JSON.
  if (p.filename !== null) boxError(u, 'bad_request', "Invalid JSON in 'attributes' field")
  try {
    return jsonLoads(fieldText(p)!)
  } catch (e) {
    if (e instanceof JSONDecodeError) boxError(u, 'bad_request', "Invalid JSON in 'attributes' field")
    throw e
  }
}

function fileOf(u: Unit, p: Part | undefined): { content: Buffer; contentType: string } {
  if (p === undefined || (p.filename === null && p.data.length === 0)) boxError(u, 'bad_request', "Missing 'file' field")
  if (p.filename === null) boxError(u, 'bad_request', "Invalid 'file' field - expected file upload")
  return { content: Buffer.from(p.data), contentType: p.type || 'application/octet-stream' }
}

function uploadFile(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fields = parseFields(ctx)
  const parts = form(ctx)
  const raw = parts.get('attributes')
  if (raw === undefined || (raw.filename === null && raw.data.length === 0)) boxError(u, 'bad_request', "Missing 'attributes' field")
  const attributes = attributesOf(u, raw)
  const name = get(attributes, 'name')
  const parent = get(attributes, 'parent', {})
  const parentId = get(parent, 'id')
  if (!truthy(name)) boxError(u, 'bad_request', "Missing 'name' in attributes")
  if (!truthy(parentId)) boxError(u, 'bad_request', "Missing 'parent.id' in attributes")
  const { content, contentType } = fileOf(u, parts.get('file'))
  const created = ops.createFile(u, { name, parentId, userId, content, contentType })
  return json(u, { total_count: 1, entries: [filterFields(m.fileDict(u, created), fields)] }, 201)
}

function uploadFileVersion(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fileId = ctx.params.file_id!
  const fields = parseFields(ctx)
  const ifMatch = header(ctx, 'if-match')
  const parts = form(ctx)
  const raw = parts.get('attributes')
  let name: unknown = null
  if (raw !== undefined && !(raw.filename === null && raw.data.length === 0)) name = get(attributesOf(u, raw), 'name')
  const { content, contentType } = fileOf(u, parts.get('file'))
  const updated = ops.uploadFileVersion(u, fileId, { content, userId, contentType, name, ifMatch })
  return json(u, { total_count: 1, entries: [filterFields(m.fileDict(u, updated), fields)] }, 201)
}

// --- Comments ---

function createComment(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const item = get(body, 'item', {})
  const itemType = get(item, 'type')
  const itemId = get(item, 'id')
  const message = get(body, 'message')
  const taggedMessage = get(body, 'tagged_message')
  if (!truthy(itemType) || !contains(['file', 'comment'], itemType)) {
    boxError(u, 'bad_request', "Missing or invalid 'item.type' - must be 'file' or 'comment'")
  }
  if (!truthy(itemId)) boxError(u, 'bad_request', "Missing required field: 'item.id'")
  if (!truthy(message)) boxError(u, 'bad_request', "Missing required field: 'message'")
  const comment = ops.createComment(u, { itemId, itemType: itemType as string, message, userId, taggedMessage })
  return json(u, filterFields(m.commentDict(u, comment), fields), 201)
}

function listFileComments(u: Unit, ctx: Ctx<C>): Out {
  const fileId = ctx.params.file_id!
  const fields = parseFields(ctx)
  const limit = qInt(ctx, 'limit', 100)
  const offset = qInt(ctx, 'offset', 0)
  const { total, comments } = ops.listFileComments(u, fileId, offset, limit)
  const entries = comments.map((c) => (fields ? filterFields(m.commentList(u, c), fields) : m.commentList(u, c)))
  return json(u, { total_count: total, entries, offset, limit })
}

function getCommentById(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const comment = ops.getCommentById(u, ctx.params.comment_id!)
  if (!comment) boxError(u, 'not_found', 'Not Found')
  return json(u, filterFields(m.commentDict(u, comment), fields))
}

function updateCommentById(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const comment = ops.updateComment(u, ctx.params.comment_id!, get(body, 'message'))
  return json(u, filterFields(m.commentDict(u, comment), fields))
}

function deleteCommentById(u: Unit, ctx: Ctx<C>): Out {
  ops.deleteComment(u, ctx.params.comment_id!)
  return { status: 204, headers: {} }
}

// --- Tasks ---

function listFileTasks(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const { total, tasks } = ops.listFileTasks(u, ctx.params.file_id!)
  const entries = tasks.map((t) => (fields ? filterFields(m.taskDict(u, t), fields) : m.taskDict(u, t)))
  return json(u, { total_count: total, entries })
}

/**
 * `datetime.fromisoformat(due_at_str.replace("Z", "+00:00"))`, as the
 * isoformat it gives; a str that is not one raises ValueError, anything else
 * AttributeError.
 */
function dueAt(value: unknown): string {
  if (typeof value !== 'string') throw new AttributeErrorPy(`'${typeName(value)}' object has no attribute 'replace'`)
  return isoformat(fromIsoformat(value.replace(/Z/g, '+00:00')))
}

class AttributeErrorPy extends Internal {}

function createTask(u: Unit, ctx: Ctx<C>): Out {
  const userId = principal(u)
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const item = get(body, 'item', {})
  const itemType = get(item, 'type')
  const fileId = get(item, 'id')
  if (itemType !== 'file') boxError(u, 'bad_request', "Missing or invalid 'item.type' - must be 'file'")
  if (!truthy(fileId)) boxError(u, 'bad_request', "Missing required field: 'item.id'")
  const action = get(body, 'action', 'review')
  const message = get(body, 'message')
  const dueAtStr = get(body, 'due_at')
  const completionRule = get(body, 'completion_rule', 'all_assignees')
  let due: string | null = null
  if (truthy(dueAtStr)) {
    try {
      due = dueAt(dueAtStr)
    } catch (e) {
      if (e instanceof ValueErrorPy) boxError(u, 'bad_request', "Invalid 'due_at' format")
      throw e
    }
  }
  const task = ops.createTask(u, { fileId, userId, message, action, dueAt: due, completionRule })
  return json(u, filterFields(m.taskDict(u, task), fields), 201)
}

function getTaskById(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const task = ops.getTaskById(u, ctx.params.task_id!)
  if (!task) boxError(u, 'not_found', 'Not Found')
  return json(u, filterFields(m.taskDict(u, task), fields))
}

function updateTaskById(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const action = get(body, 'action')
  const message = get(body, 'message')
  const dueAtStr = get(body, 'due_at')
  const completionRule = get(body, 'completion_rule')
  let due: string | null = null
  if (truthy(dueAtStr)) {
    try {
      due = dueAt(dueAtStr)
    } catch (e) {
      if (e instanceof ValueErrorPy || e instanceof AttributeErrorPy) boxError(u, 'bad_request', "Invalid 'due_at' format")
      throw e
    }
  }
  const task = ops.updateTask(u, ctx.params.task_id!, { action, message, dueAt: due, completionRule })
  return json(u, filterFields(m.taskDict(u, task), fields))
}

function deleteTaskById(u: Unit, ctx: Ctx<C>): Out {
  ops.deleteTask(u, ctx.params.task_id!)
  return { status: 204, headers: {} }
}

// --- Hubs ---

/** `_require_box_version(request)`. */
function requireBoxVersion(u: Unit, ctx: Ctx<C>): void {
  if (header(ctx, 'box-version') !== '2025.0') boxError(u, 'bad_request', 'This endpoint requires box-version: 2025.0 header')
}

function listHubs(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const fields = parseFields(ctx)
  const limit = qInt(ctx, 'limit', 100)
  const marker = q(ctx, 'marker')
  const offset = marker ? pyInt(marker) : 0
  const entries = ops.listHubs(u, offset, limit).map((h) => (fields ? filterFields(m.hubDict(u, h), fields) : m.hubDict(u, h)))
  return json(u, { entries, limit, next_marker: entries.length === limit ? String(offset + limit) : null })
}

function createHub(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const userId = principal(u)
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const title = get(body, 'title')
  const description = get(body, 'description')
  if (!truthy(title)) boxError(u, 'bad_request', "Missing required field: 'title'")
  const hub = ops.createHub(u, title, description, userId)
  return json(u, filterFields(m.hubDict(u, hub), fields), 201)
}

function getHubById(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const fields = parseFields(ctx)
  const hub = ops.getHubById(u, ctx.params.hub_id!)
  if (!hub) boxError(u, 'not_found', 'Hub not found')
  return json(u, filterFields(m.hubDict(u, hub), fields))
}

function updateHubById(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const userId = principal(u)
  const fields = parseFields(ctx)
  const body = parseJson(u, ctx)
  const hub = ops.updateHub(u, ctx.params.hub_id!, { userId, title: get(body, 'title'), description: get(body, 'description') })
  return json(u, filterFields(m.hubDict(u, hub), fields))
}

function getHubItems(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const fields = parseFields(ctx)
  const hubId = q(ctx, 'hub_id')
  if (!hubId) boxError(u, 'bad_request', "Missing required parameter: 'hub_id'")
  const limit = qInt(ctx, 'limit', 100)
  const marker = q(ctx, 'marker')
  const offset = marker ? pyInt(marker) : 0
  const entries = ops.listHubItems(u, hubId, offset, limit).map((i) => (fields ? filterFields(m.hubItemDict(i), fields) : m.hubItemDict(i)))
  return json(u, { entries, limit, next_marker: entries.length === limit ? String(offset + limit) : null })
}

/** Python's `for op in operations`. */
function each(v: unknown): unknown[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string') return [...v]
  if (isDict(v)) return Object.keys(v)
  throw new Internal(`'${typeName(v)}' object is not iterable`)
}

function manageHubItems(u: Unit, ctx: Ctx<C>): Out {
  requireBoxVersion(u, ctx)
  const userId = principal(u)
  const hubId = ctx.params.hub_id!
  const body = parseJson(u, ctx)
  const operations = get(body, 'operations', [])
  if (!truthy(operations)) boxError(u, 'bad_request', "Missing required field: 'operations'")
  const results: R[] = []
  for (const op of each(operations)) {
    const action = get(op, 'action')
    const item = get(op, 'item', {})
    const itemType = get(item, 'type')
    const itemId = get(item, 'id')
    if (!contains(['add', 'remove'], action)) {
      results.push({ status: 'error', message: `Invalid action: ${pyStr(action as never)}` })
      continue
    }
    if (!truthy(itemType) || !truthy(itemId)) {
      results.push({ status: 'error', message: 'Missing item type or id' })
      continue
    }
    try {
      if (action === 'add') {
        ops.addItemToHub(u, hubId, { itemId, itemType, userId })
        results.push({ status: 'success', item: { type: itemType, id: itemId } })
      } else {
        return {
          status: 501,
          body: jsonBody({
            type: 'error',
            status: 501,
            code: 'not_implemented',
            message: 'Remove operation is not implemented. Remote MCP only supports add_items_to_hub.',
            request_id: requestId(u),
          }),
          headers: { 'Content-Type': JSON_TYPE },
        }
      }
    } catch (e) {
      if (!(e instanceof BoxAPIError)) throw e
      results.push({ status: 'error', message: e.message })
    }
  }
  return json(u, { results })
}

// --- Collections ---

function listCollections(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const offset = qInt(ctx, 'offset', 0)
  const limit = qInt(ctx, 'limit', 100)
  const favorites = ops.getOrCreateFavorites(u)
  let entries = ops.pySlice([favorites], offset, offset + limit).map(m.collectionDict)
  if (fields) entries = entries.map((e) => filterFields(e, fields))
  return json(u, { total_count: 1, entries, offset, limit })
}

function getCollectionById(u: Unit, ctx: Ctx<C>): Out {
  const collection = ops.getCollectionById(u, ctx.params.collection_id!)
  if (!collection) boxError(u, 'not_found', 'Not Found')
  return json(u, m.collectionDict(collection))
}

function getCollectionItems(u: Unit, ctx: Ctx<C>): Out {
  const fields = parseFields(ctx)
  const offset = qInt(ctx, 'offset', 0)
  const limit = qInt(ctx, 'limit', 100)
  const result = ops.getCollectionItems(u, ctx.params.collection_id!, offset, limit, m.fileMini)
  if (fields) result.entries = (result.entries as R[]).map((e) => filterFields(e, fields))
  return json(u, result)
}

// --- Serving ---

type Handler = (u: Unit, ctx: Ctx<C>) => Out

/** Run a handler as one unit of work, as upstream's middleware runs a request. */
function serve(handler: Handler): (ctx: Ctx<C>) => Reply {
  return (ctx) => {
    const unit = new Unit(ctx.db.file, SCHEMA, ctx.clock, m.LOADERS, ctx.run)
    let out: Out
    try {
      unit.begin()
      try {
        out = handler(unit, ctx)
      } catch (e) {
        if (!(e instanceof BoxAPIError)) throw e
        out = errorOut(unit, e)
      }
      unit.commit()
    } catch (e) {
      unit.rollback()
      process.stderr.write(`agentdiff_box: ${ctx.url.pathname}: ${(e as Error).stack ?? String(e)}\n`)
      out = { status: 500, body: jsonBody({ ok: false, error: 'internal_error' }), headers: { 'Content-Type': JSON_TYPE } }
    } finally {
      unit.close()
    }
    return { status: out.status, ...(out.body === undefined ? {} : { body: out.body }), headers: out.headers }
  }
}

/** Starlette's 404 and 405, as plain text. */
const text = (status: number, body: string, headers: Record<string, string> = {}): Reply => ({
  status,
  body: Buffer.from(body),
  headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers },
})

const ROUTES: [string, string, Handler][] = [
  ['GET', '/users/me', getUserMe],
  ['GET', '/search', searchContent],
  ['POST', '/folders', createFolder],
  ['GET', '/folders/:folder_id', getFolderById],
  ['PUT', '/folders/:folder_id', updateFolderById],
  ['DELETE', '/folders/:folder_id', deleteFolderById],
  ['GET', '/folders/:folder_id/items', listFolderItems],
  ['POST', '/files/content', uploadFile],
  ['GET', '/files/:file_id', getFileById],
  ['PUT', '/files/:file_id', updateFileById],
  ['DELETE', '/files/:file_id', deleteFileById],
  ['GET', '/files/:file_id/content', downloadFile],
  ['POST', '/files/:file_id/content', uploadFileVersion],
  ['GET', '/files/:file_id/download', downloadFileDirect],
  ['GET', '/files/:file_id/comments', listFileComments],
  ['GET', '/files/:file_id/tasks', listFileTasks],
  ['POST', '/comments', createComment],
  ['GET', '/comments/:comment_id', getCommentById],
  ['PUT', '/comments/:comment_id', updateCommentById],
  ['DELETE', '/comments/:comment_id', deleteCommentById],
  ['POST', '/tasks', createTask],
  ['GET', '/tasks/:task_id', getTaskById],
  ['PUT', '/tasks/:task_id', updateTaskById],
  ['DELETE', '/tasks/:task_id', deleteTaskById],
  ['GET', '/hubs', listHubs],
  ['POST', '/hubs', createHub],
  ['GET', '/hubs/:hub_id', getHubById],
  ['PUT', '/hubs/:hub_id', updateHubById],
  ['GET', '/hub_items', getHubItems],
  ['POST', '/hubs/:hub_id/manage_items', manageHubItems],
  ['GET', '/collections', listCollections],
  ['GET', '/collections/:collection_id', getCollectionById],
  ['GET', '/collections/:collection_id/items', getCollectionItems],
]

export function boxRoutes(): KitRoute<C>[] {
  const routes = ROUTES.map(([method, path, handler]) => route<C>(method, `/2.0${path}`, serve(handler), { write: true }))
  // What Starlette's router answers for a path no route takes: 405 where one
  // takes another method (its Allow, the first such route's), else 404.
  const shapes = ROUTES.map(([method, path]) => ({ method, re: new RegExp(`^/2\\.0${path.replace(/:[a-z_]+/g, '[^/]+')}$`) }))
  const fallback = (ctx: Ctx<C>): Reply => {
    const hit = shapes.find((s) => s.re.test(ctx.url.pathname))
    if (hit) return text(405, 'Method Not Allowed', { allow: hit.method === 'GET' ? 'GET, HEAD' : hit.method })
    return text(404, 'Not Found')
  }
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) routes.push(route<C>(method, '/2.0/*rest', fallback))
  return routes
}
