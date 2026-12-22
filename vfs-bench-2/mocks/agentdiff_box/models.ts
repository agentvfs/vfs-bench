/**
 * Upstream's Box models' relationships and serializers
 * (backend/src/services/box/database/schema.py), each method statement for
 * statement over the unit's rows.
 */
import { str as pyStr, truthy } from '../automationbench/py.ts'
import type { Loader, Row, Unit } from '../agentdiff/store.ts'

type R = Row & Record<string, any>

const user = (col: string): Loader => (u, row) => u.get('box_users', row[col])
const folder = (col: string): Loader => (u, row) => u.get('box_folders', row[col])
const file = (col: string): Loader => (u, row) => u.get('box_files', row[col])

/** Each model's relationships, as the ORM loads them. */
export const LOADERS: Record<string, Record<string, Loader>> = {
  box_folders: {
    parent: folder('parent_id'),
    created_by: user('created_by_id'),
    modified_by: user('modified_by_id'),
    owned_by: user('owned_by_id'),
    // No order_by: Postgres' order, here the rows' own.
    children: (u, row) => u.select('box_folders', 'parent_id = ?', [row.id as string], 'ORDER BY rowid'),
    files: (u, row) => u.select('box_files', 'parent_id = ?', [row.id as string], 'ORDER BY rowid'),
  },
  box_files: {
    parent: folder('parent_id'),
    created_by: user('created_by_id'),
    modified_by: user('modified_by_id'),
    owned_by: user('owned_by_id'),
    // order_by="FileVersion.version_number.desc()"
    versions: (u, row) => u.select('box_file_versions', 'file_id = ?', [row.id as string], 'ORDER BY version_number DESC, rowid'),
  },
  box_file_versions: {
    modified_by: user('modified_by_id'),
    trashed_by: user('trashed_by_id'),
    restored_by: user('restored_by_id'),
  },
  box_comments: { created_by: user('created_by_id') },
  box_tasks: {
    item: file('item_id'),
    created_by: user('created_by_id'),
    assignments: (u, row) => u.select('box_task_assignments', 'task_id = ?', [row.id as string], 'ORDER BY rowid'),
  },
  box_task_assignments: {
    item: file('item_id'),
    assigned_to: user('assigned_to_id'),
    assigned_by: user('assigned_by_id'),
  },
  box_hubs: {
    created_by: user('created_by_id'),
    updated_by: user('updated_by_id'),
    items: (u, row) => u.select('box_hub_items', 'hub_id = ?', [row.id as string], 'ORDER BY rowid'),
  },
  box_hub_items: { added_by: user('added_by_id') },
}

const iso = (v: unknown) => (v === null || v === undefined ? null : v)

// --- User ---

export function userMini(u: R): R {
  return { type: 'user', id: u.id, name: u.name, login: u.login }
}

const mini = (v: R | null) => (v ? userMini(v) : null)

/** `_empty_user_mini()`. */
const emptyUserMini = (): R => ({ type: 'user', id: '', name: '', login: '' })

export function userDict(u: R): R {
  return {
    type: 'user',
    id: u.id,
    name: u.name,
    login: u.login,
    status: u.status,
    job_title: u.job_title,
    phone: u.phone,
    address: u.address,
    avatar_url: u.avatar_url,
    language: u.language,
    timezone: u.timezone,
    space_amount: u.space_amount,
    space_used: u.space_used,
    max_upload_size: u.max_upload_size,
    notification_email: u.notification_email,
    role: u.role,
    enterprise: u.enterprise,
    tracking_codes: u.tracking_codes,
    can_see_managed_users: u.can_see_managed_users,
    is_sync_enabled: u.is_sync_enabled,
    is_external_collab_restricted: u.is_external_collab_restricted,
    is_exempt_from_device_limits: u.is_exempt_from_device_limits,
    is_exempt_from_login_verification: u.is_exempt_from_login_verification,
    is_platform_access_only: u.is_platform_access_only,
    my_tags: u.my_tags,
    hostname: u.hostname,
    external_app_user_id: u.external_app_user_id,
    created_at: iso(u.created_at),
    modified_at: iso(u.modified_at),
  }
}

// --- Collection ---

export function collectionDict(c: R): R {
  return { id: c.id, type: c.type, name: c.name, collection_type: c.collection_type }
}

/** `_get_collections_dict()`, a folder's or a file's. */
function collectionsDict(item: R): R[] {
  const colls = item.collections as unknown[] | null
  if (colls === null || !truthy(colls)) return []
  return colls.map((c) => {
    let id: unknown = c
    if (typeof c === 'object' && c !== null && !Array.isArray(c)) {
      const d = c as R
      id = Object.hasOwn(d, 'id') ? d.id : c
    }
    return { id: pyStr(id as never), type: 'collection', name: 'Favorites', collection_type: 'favorites' }
  })
}

// --- Folder ---

export function folderMini(f: R): R {
  return { type: 'folder', id: f.id, sequence_id: f.sequence_id, etag: f.etag, name: f.name }
}

/**
 * `_get_path_collection(ancestor_cache)`: the materialized path's folders,
 * from the cache or one query; a path of "/" or none is the root's.
 */
export function pathCollection(u: Unit, item: R, cache?: Map<string, R>): R {
  const path = item.path as string | null
  if (path && path !== '/') {
    const ids = path
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter((s) => s)
    if (ids.length === 0) return { total_count: 0, entries: [] }
    if (cache !== undefined) {
      const entries = ids.filter((id) => cache.has(id)).map((id) => cache.get(id)!)
      return { total_count: entries.length, entries }
    }
    const found = new Map(
      u.db
        .prepare(`SELECT id, sequence_id, etag, name FROM box_folders WHERE id IN (${ids.map(() => '?').join(', ')})`)
        .all(...ids)
        .map((r) => [(r as R).id as string, r as R]),
    )
    const entries = ids
      .filter((id) => found.has(id))
      .map((id) => {
        const r = found.get(id)!
        return { type: 'folder', id: r.id, sequence_id: r.sequence_id, etag: r.etag, name: r.name }
      })
    return { total_count: entries.length, entries }
  }
  if (path === '/') return { total_count: 0, entries: [] }
  const entries: R[] = []
  let current = u.rel<R | null>(item, 'parent')
  while (current) {
    entries.unshift(folderMini(current))
    current = u.rel<R | null>(current, 'parent')
  }
  return { total_count: entries.length, entries }
}

export function folderSearch(u: Unit, f: R, cache?: Map<string, R>): R {
  const parent = u.rel<R | null>(f, 'parent')
  return {
    id: f.id,
    type: 'folder',
    name: f.name,
    parent: parent ? folderMini(parent) : null,
    sequence_id: f.sequence_id,
    etag: f.etag,
    size: f.size,
    trashed_at: iso(f.trashed_at),
    modified_at: iso(f.modified_at),
    created_at: iso(f.created_at),
    path_collection: pathCollection(u, f, cache),
    modified_by: mini(u.rel(f, 'modified_by')),
    item_status: f.item_status,
    content_created_at: iso(f.content_created_at),
    content_modified_at: iso(f.content_modified_at),
    created_by: mini(u.rel(f, 'created_by')),
    description: f.description || '',
    folder_upload_email: f.folder_upload_email,
    owned_by: mini(u.rel(f, 'owned_by')),
    purged_at: iso(f.purged_at),
    shared_link: f.shared_link,
  }
}

export function folderDict(u: Unit, f: R, includeItems = false): R {
  const parent = u.rel<R | null>(f, 'parent')
  const createdBy = u.rel<R | null>(f, 'created_by')
  const modifiedBy = u.rel<R | null>(f, 'modified_by')
  const result: R = {
    type: 'folder',
    id: f.id,
    sequence_id: f.sequence_id,
    etag: f.etag,
    name: f.name,
    description: f.description,
    size: f.size,
    item_status: f.item_status,
    tags: truthy(f.tags) ? f.tags : [],
    collections: collectionsDict(f),
    shared_link: f.shared_link,
    folder_upload_email: f.folder_upload_email,
    created_at: iso(f.created_at),
    modified_at: iso(f.modified_at),
    trashed_at: iso(f.trashed_at),
    purged_at: iso(f.purged_at),
    content_created_at: iso(f.content_created_at),
    content_modified_at: iso(f.content_modified_at),
    created_by: createdBy ? userMini(createdBy) : emptyUserMini(),
    modified_by: modifiedBy ? userMini(modifiedBy) : emptyUserMini(),
    owned_by: mini(u.rel(f, 'owned_by')),
    parent: parent ? folderMini(parent) : null,
    path_collection: pathCollection(u, f),
    sync_state: f.sync_state,
    has_collaborations: f.has_collaborations,
    permissions: f.permissions,
    can_non_owners_invite: f.can_non_owners_invite,
    is_externally_owned: f.is_externally_owned,
    metadata: f.box_metadata,
    is_collaboration_restricted_to_enterprise: f.is_collaboration_restricted_to_enterprise,
    allowed_shared_link_access_levels: f.allowed_shared_link_access_levels,
    allowed_invitee_roles: f.allowed_invitee_roles,
    watermark_info: f.watermark_info,
    is_accessible_via_shared_link: f.is_accessible_via_shared_link,
    can_non_owners_view_collaborators: f.can_non_owners_view_collaborators,
    classification: f.classification,
    is_associated_with_app_item: f.is_associated_with_app_item,
  }
  const children = u.rel<R[]>(f, 'children')
  const files = u.rel<R[]>(f, 'files')
  const totalCount = children !== null ? children.length + files.length : 0
  const order = [
    { by: 'type', direction: 'ASC' },
    { by: 'name', direction: 'ASC' },
  ]
  result.item_collection = {
    total_count: totalCount,
    entries: includeItems ? [...children.map(folderMini), ...files.map((x) => fileMini(u, x))] : [],
    offset: 0,
    limit: 100,
    order,
  }
  return result
}

// --- File ---

export function versionMini(v: R): R {
  return { type: 'file_version', id: v.id, sha1: v.sha_1 }
}

/** `_get_file_version_dict()`: the first of the loaded versions. */
function fileVersionDict(u: Unit, f: R): R | null {
  const versions = u.rel<R[]>(f, 'versions')
  return versions.length > 0 ? versionMini(versions[0]!) : null
}

export function fileMini(u: Unit, f: R): R {
  return {
    type: 'file',
    id: f.id,
    file_version: fileVersionDict(u, f),
    sequence_id: f.sequence_id,
    etag: f.etag,
    sha1: f.sha_1,
    name: f.name,
  }
}

export function fileSearch(u: Unit, f: R, cache?: Map<string, R>): R {
  const parent = u.rel<R | null>(f, 'parent')
  return {
    id: f.id,
    type: 'file',
    name: f.name,
    parent: parent ? folderMini(parent) : null,
    sequence_id: f.sequence_id,
    etag: f.etag,
    size: f.size,
    trashed_at: iso(f.trashed_at),
    modified_at: iso(f.modified_at),
    created_at: iso(f.created_at),
    path_collection: pathCollection(u, f, cache),
    modified_by: mini(u.rel(f, 'modified_by')),
    item_status: f.item_status,
    content_created_at: iso(f.content_created_at),
    content_modified_at: iso(f.content_modified_at),
    created_by: mini(u.rel(f, 'created_by')),
    description: f.description || '',
    sha1: f.sha_1,
    file_version: fileVersionDict(u, f),
    folder_upload_email: null,
    owned_by: mini(u.rel(f, 'owned_by')),
    purged_at: iso(f.purged_at),
    shared_link: f.shared_link,
  }
}

/** `_get_extension()`. */
function extensionOf(f: R): string {
  const name = f.name as string | null
  if (name && name.includes('.')) return name.slice(name.lastIndexOf('.') + 1)
  return ''
}

export function fileDict(u: Unit, f: R): R {
  const parent = u.rel<R | null>(f, 'parent')
  return {
    type: 'file',
    id: f.id,
    sequence_id: f.sequence_id,
    etag: f.etag,
    sha1: f.sha_1,
    name: f.name,
    description: f.description,
    size: f.size,
    item_status: f.item_status,
    version_number: f.version_number,
    comment_count: f.comment_count,
    extension: f.extension || extensionOf(f),
    lock: f.lock,
    tags: truthy(f.tags) ? f.tags : [],
    collections: collectionsDict(f),
    shared_link: f.shared_link,
    file_version: fileVersionDict(u, f),
    permissions: f.permissions,
    is_package: f.is_package,
    is_accessible_via_shared_link: f.is_accessible_via_shared_link,
    is_externally_owned: f.is_externally_owned,
    has_collaborations: f.has_collaborations,
    is_associated_with_app_item: f.is_associated_with_app_item,
    allowed_invitee_roles: f.allowed_invitee_roles,
    shared_link_permission_options: f.shared_link_permission_options,
    expiring_embed_link: f.expiring_embed_link,
    watermark_info: f.watermark_info,
    metadata: f.box_metadata,
    representations: f.representations,
    classification: f.classification,
    uploader_display_name: f.uploader_display_name,
    created_at: iso(f.created_at),
    modified_at: iso(f.modified_at),
    trashed_at: iso(f.trashed_at),
    purged_at: iso(f.purged_at),
    content_created_at: iso(f.content_created_at),
    content_modified_at: iso(f.content_modified_at),
    expires_at: iso(f.expires_at),
    disposition_at: iso(f.disposition_at),
    created_by: mini(u.rel(f, 'created_by')),
    modified_by: mini(u.rel(f, 'modified_by')),
    owned_by: mini(u.rel(f, 'owned_by')),
    parent: parent ? folderMini(parent) : null,
    path_collection: pathCollection(u, f),
  }
}

// --- Comment, Task, Hub ---

export function commentList(u: Unit, c: R): R {
  return {
    type: 'comment',
    id: c.id,
    is_reply_comment: c.is_reply_comment,
    message: c.message,
    created_by: mini(u.rel(c, 'created_by')),
    created_at: iso(c.created_at),
  }
}

export function commentDict(u: Unit, c: R): R {
  return {
    type: 'comment',
    id: c.id,
    is_reply_comment: c.is_reply_comment,
    message: c.message,
    tagged_message: c.tagged_message,
    item: { type: c.item_type, id: c.item_id },
    created_by: mini(u.rel(c, 'created_by')),
    created_at: iso(c.created_at),
    modified_at: iso(c.modified_at),
  }
}

export function assignmentDict(u: Unit, a: R): R {
  const result: R = {
    type: 'task_assignment',
    id: a.id,
    message: a.message,
    resolution_state: a.resolution_state,
    assigned_at: iso(a.assigned_at),
    reminded_at: iso(a.reminded_at),
    completed_at: iso(a.completed_at),
    assigned_to: mini(u.rel(a, 'assigned_to')),
    assigned_by: mini(u.rel(a, 'assigned_by')),
  }
  const item = u.rel<R | null>(a, 'item')
  if (item) result.item = fileMini(u, item)
  else if (a.item_id) result.item = { type: a.item_type, id: a.item_id }
  return result
}

export function taskDict(u: Unit, t: R): R {
  const item = u.rel<R | null>(t, 'item')
  const assignments = u.rel<R[]>(t, 'assignments')
  return {
    type: 'task',
    id: t.id,
    message: t.message,
    action: t.action,
    is_completed: t.is_completed,
    completion_rule: t.completion_rule,
    due_at: iso(t.due_at),
    item: item ? fileMini(u, item) : null,
    created_by: mini(u.rel(t, 'created_by')),
    created_at: iso(t.created_at),
    task_assignment_collection: {
      total_count: assignments.length,
      entries: assignments.map((a) => assignmentDict(u, a)),
    },
  }
}

export function hubDict(u: Unit, h: R): R {
  return {
    type: 'hubs',
    id: h.id,
    title: h.title,
    description: h.description,
    is_ai_enabled: h.is_ai_enabled,
    is_collaboration_restricted_to_enterprise: h.is_collaboration_restricted_to_enterprise,
    can_non_owners_invite: h.can_non_owners_invite,
    can_shared_link_be_created: h.can_shared_link_be_created,
    view_count: h.view_count,
    created_by: mini(u.rel(h, 'created_by')),
    updated_by: mini(u.rel(h, 'updated_by')),
    created_at: iso(h.created_at),
    updated_at: iso(h.updated_at),
  }
}

export function hubItemDict(i: R): R {
  return { type: i.item_type, id: i.item_id, name: i.item_name }
}
