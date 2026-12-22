/**
 * What the Agent-Diff fakes share: a request's unit of work over the run's
 * SQLite, as upstream's SQLAlchemy session does it, and the kit wiring.
 *
 * Upstream (agent-diff-bench/agent-diff @ 3bb9c40, MIT) serves each request
 * in one session on the environment's Postgres schema
 * (`IsolationMiddleware`): the session commits when the handler returns,
 * even with an error reply it built from a `BoxAPIError`, and rolls back
 * when the handler raises anything else, which then answers 500
 * `{"ok": false, "error": "internal_error"}`. A `Unit` is that session:
 * an identity map of the rows it loaded (a row loaded twice is the same
 * object, its attributes as the session last set them), relationships
 * loaded once and kept, autoflush before each query, ORM defaults on insert
 * and `onupdate` columns on an update that changes something. Each
 * request's work runs in a SQLite transaction, committed or rolled back as
 * upstream's session is.
 *
 * Values are Python's as psycopg2 reads them back: a timestamp is its
 * `isoformat()` (naive, as upstream's `timestamp without time zone`
 * columns keep it), JSONB is its value (`py.ts`'s, so `1.0` stays a float),
 * a boolean a boolean. `schema.json`, written beside each fake by
 * harbor/agentdiff.py from upstream's models, gives each column's type and
 * ORM defaults.
 *
 * At seed, each of upstream's tables is copied to `<table>_snapshot_before`,
 * as upstream's differ snapshots an environment when a run starts; the
 * verifier diffs the run's tables against these. A content row the seed
 * gives by path (`agentdiff_blob`) keeps its bytes in upstream's checkout,
 * read there when served.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import type { Clock } from '../../submodule/mirage/integ/server/kit/typescript/index.ts'
import { PyFloat, dumps, loads, type Py } from '../automationbench/py.ts'

/** Upstream's checkout, where `agentdiff/setup.py` puts it. */
export const UPSTREAM = process.env.AGENTDIFF_SRC ?? join(import.meta.dirname, '..', '..', 'state', 'agentdiff', 'src')

export type Kind =
  | 'str'
  | 'int'
  | 'bool'
  | 'datetime'
  | 'datetimetz'
  | 'date'
  | 'json'
  | 'bytes'
  | 'float'
  | 'decimal'
  | 'array'
  | 'uuid'

export interface Column {
  name: string
  kind: Kind
  pk?: true
  default?: { value: unknown } | { call: string }
  onupdate?: { call: string }
  /** What an INSERT that leaves the column out gets (the seed's). */
  server_default?: unknown
}

export interface Schema {
  service: string
  tables: Record<string, Column[]>
}

export function loadSchema(dir: string): Schema {
  return JSON.parse(readFileSync(join(dir, 'schema.json'), 'utf8')) as Schema
}

/** A row as the session holds it: each column's Python value. */
export type Row = Record<string, unknown>

/** Anything upstream raises that its handler does not catch: a 500, and a rollback. */
export class Internal extends Error {}

// --- Python's datetimes --------------------------------------------------

/** `datetime.isoformat()` of a moment in milliseconds, naive. */
export function isoOfMs(ms: number): string {
  const d = new Date(ms)
  const base = d.toISOString().slice(0, 19)
  const millis = d.getUTCMilliseconds()
  return millis === 0 ? base : `${base}.${String(millis).padStart(3, '0')}000`
}

interface Parsed {
  y: number
  mo: number
  d: number
  h: number
  mi: number
  s: number
  us: number
  /** Offset in seconds east of UTC, or null when naive. */
  off: number | null
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

function daysIn(y: number, m: number): number {
  return [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!
}

/**
 * Python 3.14's `datetime.fromisoformat`, for the forms it takes: an
 * extended or basic date, any one separator, a time of hours to
 * microseconds (more fraction digits are cut), an offset or `Z`. Throws
 * `Internal` with Python's message where it raises ValueError.
 */
export function fromIsoformat(text: string): Parsed {
  const bad = (): never => {
    throw new ValueErrorPy(`Invalid isoformat string: ${pyRepr(text)}`)
  }
  const m = /^(\d{4})(?:-(\d{2})-(\d{2})|(\d{2})(\d{2}))(?:.(.*))?$/su.exec(text)
  if (m === null) return bad()
  const y = Number(m[1])
  const mo = Number(m[2] ?? m[4])
  const d = Number(m[3] ?? m[5])
  if (mo < 1 || mo > 12 || d < 1 || d > daysIn(y, mo) || y < 1) return bad()
  let h = 0
  let mi = 0
  let s = 0
  let us = 0
  let off: number | null = null
  if (m[6] !== undefined) {
    const t =
      /^(\d{2})(?::?(\d{2})(?::?(\d{2})(?:[.,](\d+))?)?)?(?:(Z)|([+-])(\d{2})(?::?(\d{2})(?::?(\d{2})(?:[.,](\d+))?)?)?)?$/u.exec(
        m[6],
      )
    if (t === null) return bad()
    h = Number(t[1])
    mi = Number(t[2] ?? 0)
    s = Number(t[3] ?? 0)
    us = t[4] === undefined ? 0 : Number(t[4].slice(0, 6).padEnd(6, '0'))
    if (h > 23 || mi > 59 || s > 59) return bad()
    if (t[5] !== undefined) off = 0
    else if (t[6] !== undefined) {
      const oh = Number(t[7])
      const om = Number(t[8] ?? 0)
      const os = Number(t[9] ?? 0)
      if (oh > 23 || om > 59 || os > 59) return bad()
      off = (t[6] === '-' ? -1 : 1) * (oh * 3600 + om * 60 + os)
    }
  }
  return { y, mo, d, h, mi, s, us, off }
}

/** `isoformat()` of a parsed datetime, aware or naive. */
export function isoformat(p: Parsed): string {
  let out = `${pad(p.y, 4)}-${pad(p.mo)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`
  if (p.us !== 0) out += `.${pad(p.us, 6)}`
  if (p.off !== null) {
    const sign = p.off < 0 ? '-' : '+'
    const a = Math.abs(p.off)
    out += `${sign}${pad(Math.floor(a / 3600))}:${pad(Math.floor((a % 3600) / 60))}`
    if (a % 60 !== 0) out += `:${pad(a % 60)}`
  }
  return out
}

/**
 * The naive UTC `isoformat()` Postgres keeps of a datetime psycopg2 sends to
 * a `timestamp without time zone` column: an aware one is converted to the
 * session's zone (UTC), a naive one kept.
 */
export function naiveUtc(value: string): string {
  const p = fromIsoformat(value)
  if (p.off === null) return isoformat(p)
  const ms = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - p.off * 1000
  const d = new Date(ms)
  return isoformat({
    y: d.getUTCFullYear(),
    mo: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    h: d.getUTCHours(),
    mi: d.getUTCMinutes(),
    s: d.getUTCSeconds(),
    us: p.us,
    off: null,
  })
}

/** A Python ValueError, for the handlers that catch one. */
export class ValueErrorPy extends Error {}

/** Python's `repr` of a str. */
export function pyRepr(text: string): string {
  const q = text.includes("'") && !text.includes('"') ? '"' : "'"
  let out = q
  for (const ch of text) {
    const c = ch.codePointAt(0)!
    if (ch === q || ch === '\\') out += `\\${ch}`
    else if (ch === '\n') out += '\\n'
    else if (ch === '\r') out += '\\r'
    else if (ch === '\t') out += '\\t'
    else if (c < 0x20 || c === 0x7f) out += `\\x${c.toString(16).padStart(2, '0')}`
    else out += ch
  }
  return out + q
}

// --- The unit of work ----------------------------------------------------

interface State {
  table: string
  /** Each column as last flushed; what an update is measured against. */
  committed: Row
  /** Relationships loaded, by name. */
  rels: Map<string, unknown>
  deleted: boolean
}

/** How a relationship loads: a row's related row, or its rows. */
export type Loader = (unit: Unit, row: Row) => unknown

export class Unit {
  readonly db: DatabaseSync
  readonly schema: Schema
  private readonly clock: Clock
  private readonly identity = new Map<string, Row>()
  private readonly states = new WeakMap<Row, State>()
  private readonly loaders: Record<string, Record<string, Loader>>
  private readonly seed: string

  constructor(file: string, schema: Schema, clock: Clock, loaders: Record<string, Record<string, Loader>>, seed: string) {
    this.db = new DatabaseSync(file)
    this.db.exec('PRAGMA foreign_keys = OFF')
    this.schema = schema
    this.clock = clock
    this.loaders = loaders
    this.seed = seed
  }

  /** `datetime.utcnow()`: the run's clock, a tick per call. */
  utcnow(): string {
    return isoOfMs(this.clock.nowMs())
  }

  /** The run's clock as it stands, without a tick: a read of the time that writes nothing. */
  peekMs(): number {
    return Date.parse(this.clock.lastIso())
  }

  /** The run's environment value, as upstream's environment row holds it. */
  env(name: string): string | null {
    const row = this.db.prepare('SELECT value FROM agentdiff_env WHERE name = ?').get(name) as { value: string } | undefined
    return row?.value ?? null
  }

  /**
   * Upstream's `random.randint(lo, hi)` stand-in: the run's draws, in order,
   * from a counter the run keeps, so a fake restarted mid-run goes on.
   */
  randint(lo: number, hi: number): number {
    const row = this.db.prepare("SELECT value FROM agentdiff_env WHERE name = 'draws'").get() as { value: string } | undefined
    const n = Number(row?.value ?? '0')
    this.db.prepare("INSERT OR REPLACE INTO agentdiff_env (name, value) VALUES ('draws', ?)").run(String(n + 1))
    const digest = createHash('sha256').update(`${this.seed}:${n}`).digest()
    const span = BigInt(hi - lo + 1)
    return lo + Number(digest.readBigUInt64BE(0) % span)
  }

  /** `uuid.uuid4().hex`, from the run's draws. */
  uuidHex(): string {
    let out = ''
    while (out.length < 32) out += this.randint(0, 0xffff).toString(16).padStart(4, '0')
    return out.slice(0, 12) + '4' + out.slice(13, 16) + '89ab'[this.randint(0, 3)] + out.slice(17, 32)
  }

  columns(table: string): Column[] {
    const cols = this.schema.tables[table]
    if (cols === undefined) throw new Error(`no table ${table}`)
    return cols
  }

  private pkCols(table: string): string[] {
    return this.columns(table)
      .filter((c) => c.pk)
      .map((c) => c.name)
  }

  private key(table: string, row: Row): string {
    return `${table}\u0000${this.pkCols(table)
      .map((c) => String(row[c]))
      .join('\u0000')}`
  }

  /** A stored value as Python reads it. */
  private decode(kind: Kind, value: unknown): unknown {
    if (value === null || value === undefined) return null
    switch (kind) {
      case 'int':
        return typeof value === 'bigint' ? Number(value) : value
      case 'bool':
        return value === 1 || value === 1n || value === true
      case 'json':
      case 'array':
        return loads(String(value))
      case 'bytes':
        return Buffer.from(value as Uint8Array)
      default:
        return value
    }
  }

  /** A Python value as it is stored. */
  private encode(kind: Kind, value: unknown): SQLInputValue {
    if (value === null || value === undefined) return null
    switch (kind) {
      case 'bool':
        return value ? 1 : 0
      case 'int':
        return value as number
      case 'json':
      case 'array':
        return dumps(value, { separators: [',', ':'], ensureAscii: false })
      case 'datetime':
        return naiveUtc(String(value))
      case 'bytes':
        return value as Uint8Array
      case 'float':
        return value instanceof PyFloat ? value.value : (value as number)
      default:
        return value as SQLInputValue
    }
  }

  private equal(kind: Kind, a: unknown, b: unknown): boolean {
    if (a === null || a === undefined || b === null || b === undefined) return (a ?? null) === (b ?? null)
    if (kind === 'json' || kind === 'array') return this.encode(kind, a) === this.encode(kind, b)
    if (kind === 'datetime') return naiveUtc(String(a)) === naiveUtc(String(b))
    if (kind === 'bytes') return Buffer.compare(a as Buffer, b as Buffer) === 0
    return a === b
  }

  /**
   * Rows of `table` by a SQL condition, through the identity map: a row
   * already loaded is that object, as it is. Flushes first (autoflush).
   * `eager` names relationships to load now, where not already loaded.
   */
  select(table: string, where = '1', params: SQLInputValue[] = [], tail = '', eager: string[] = []): Row[] {
    this.flush()
    const raw = this.db.prepare(`SELECT * FROM "${table}" WHERE ${where} ${tail}`).all(...params) as Record<string, unknown>[]
    const cols = this.columns(table)
    const out: Row[] = []
    for (const r of raw) {
      const row: Row = {}
      for (const c of cols) row[c.name] = this.decode(c.kind, r[c.name])
      const k = this.key(table, row)
      const live = this.identity.get(k)
      if (live !== undefined && !this.states.get(live)!.deleted) {
        out.push(live)
        continue
      }
      this.identity.set(k, row)
      this.states.set(row, { table, committed: { ...row }, rels: new Map(), deleted: false })
      out.push(row)
    }
    for (const row of out) for (const name of eager) this.rel(row, name)
    return out
  }

  /** `SELECT count(*)`, after a flush. */
  count(table: string, where = '1', params: SQLInputValue[] = []): number {
    this.flush()
    const r = this.db.prepare(`SELECT count(*) AS n FROM "${table}" WHERE ${where}`).get(...params) as { n: number }
    return Number(r.n)
  }

  /** One row by its key, from the identity map when it is there (`Session.get`). */
  get(table: string, id: unknown): Row | null {
    if (id === null || id === undefined) return null
    const pk = this.pkCols(table)
    const live = this.identity.get(`${table}\u0000${String(id)}`)
    if (live !== undefined) return this.states.get(live)!.deleted ? null : live
    return this.select(table, `"${pk[0]}" = ?`, [id as SQLInputValue])[0] ?? null
  }

  /** A relationship of a row: loaded once, then as it was loaded. */
  rel<T = unknown>(row: Row, name: string): T {
    const st = this.states.get(row)!
    if (!st.rels.has(name)) {
      const loader = this.loaders[st.table]?.[name]
      if (loader === undefined) throw new Error(`${st.table} has no relationship ${name}`)
      st.rels.set(name, loader(this, row))
    }
    return st.rels.get(name) as T
  }

  /** Set a relationship as the ORM does when a handler assigns one. */
  setRel(row: Row, name: string, value: unknown): void {
    this.states.get(row)!.rels.set(name, value)
  }

  /** Forget a loaded relationship (an expired attribute). */
  expireRel(row: Row, name: string): void {
    this.states.get(row)!.rels.delete(name)
  }

  private fill(table: string, values: Row): Row {
    const row: Row = {}
    for (const c of this.columns(table)) {
      const given = Object.hasOwn(values, c.name) ? values[c.name] : undefined
      // The ORM leaves a None out of the INSERT, so the column's default
      // applies, but for JSON, whose None is JSON's null.
      if (given !== undefined && (given !== null || c.kind === 'json')) {
        row[c.name] = given
        continue
      }
      const d = c.default
      if (d === undefined) row[c.name] = null
      else if ('value' in d) row[c.name] = d.value
      // `datetime.now` is UTC's wall time in upstream's image, as utcnow.
      else if (d.call === 'datetime.utcnow' || d.call === 'datetime.now') row[c.name] = this.utcnow()
      else if (d.call === 'list') row[c.name] = []
      else if (d.call === 'dict') row[c.name] = {}
      else throw new Error(`${table}.${c.name}: default ${d.call}`)
    }
    return row
  }

  /** `session.add(Model(...))` then a flush: the row, inserted with its defaults. */
  add(table: string, values: Row): Row {
    this.flush()
    const row = this.fill(table, values)
    const cols = this.columns(table)
    this.db
      .prepare(`INSERT INTO "${table}" (${cols.map((c) => `"${c.name}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
      .run(...cols.map((c) => this.encode(c.kind, row[c.name])))
    this.identity.set(this.key(table, row), row)
    this.states.set(row, { table, committed: { ...row }, rels: new Map(), deleted: false })
    return row
  }

  /** `session.delete(row)` then a flush. */
  delete(row: Row): void {
    this.flush()
    const st = this.states.get(row)!
    const pk = this.pkCols(st.table)
    this.db.prepare(`DELETE FROM "${st.table}" WHERE ${pk.map((c) => `"${c}" = ?`).join(' AND ')}`).run(...pk.map((c) => row[c] as SQLInputValue))
    st.deleted = true
    this.identity.delete(this.key(st.table, row))
  }

  /** Write every loaded row's changed columns, and its `onupdate` ones. */
  flush(): void {
    for (const row of this.identity.values()) {
      const st = this.states.get(row)!
      if (st.deleted) continue
      const cols = this.columns(st.table)
      const changed = cols.filter((c) => !this.equal(c.kind, row[c.name], st.committed[c.name]))
      if (changed.length === 0) continue
      for (const c of cols) {
        if (c.onupdate !== undefined && !changed.includes(c)) {
          row[c.name] = this.utcnow()
          changed.push(c)
        }
      }
      const pk = this.pkCols(st.table)
      this.db
        .prepare(`UPDATE "${st.table}" SET ${changed.map((c) => `"${c.name}" = ?`).join(', ')} WHERE ${pk.map((c) => `"${c}" = ?`).join(' AND ')}`)
        .run(...changed.map((c) => this.encode(c.kind, row[c.name])), ...pk.map((c) => st.committed[c] as SQLInputValue))
      for (const c of changed) st.committed[c.name] = row[c.name]
    }
  }

  /**
   * A bulk UPDATE (`session.execute(update(...))`): the statement, its
   * `onupdate` columns set once, and the loaded rows it touched refreshed in
   * those columns, as the ORM's synchronize step leaves them.
   */
  bulkUpdate(table: string, set: string, setParams: SQLInputValue[], where: string, whereParams: SQLInputValue[], refresh: string[]): void {
    this.flush()
    const cols = this.columns(table)
    const extra = cols.filter((c) => c.onupdate !== undefined)
    const now = extra.length > 0 ? this.utcnow() : null
    const pk = this.pkCols(table)
    const keys = this.db.prepare(`SELECT ${pk.map((c) => `"${c}"`).join(', ')} FROM "${table}" WHERE ${where}`).all(...whereParams) as Row[]
    this.db
      .prepare(`UPDATE "${table}" SET ${set}${extra.map((c) => `, "${c.name}" = ?`).join('')} WHERE ${where}`)
      .run(...setParams, ...extra.map(() => now), ...whereParams)
    for (const k of keys) {
      const live = this.identity.get(this.key(table, k))
      if (live === undefined) continue
      const fresh = this.db.prepare(`SELECT * FROM "${table}" WHERE ${pk.map((c) => `"${c}" = ?`).join(' AND ')}`).get(
        ...pk.map((c) => live[c] as SQLInputValue),
      ) as Record<string, unknown>
      const st = this.states.get(live)!
      for (const name of [...refresh, ...extra.map((c) => c.name)]) {
        const c = cols.find((x) => x.name === name)!
        live[name] = this.decode(c.kind, fresh[name])
        st.committed[name] = live[name]
      }
    }
  }

  /** A row by its whole key, a composite one too (`Session.get(Model, (a, b))`). */
  getKey(table: string, key: unknown[]): Row | null {
    if (key.some((v) => v === null || v === undefined)) return null
    const live = this.identity.get(`${table}\u0000${key.map(String).join('\u0000')}`)
    if (live !== undefined) return this.states.get(live)!.deleted ? null : live
    const pk = this.pkCols(table)
    return this.select(table, pk.map((c) => `"${c}" = ?`).join(' AND '), key as SQLInputValue[], 'LIMIT 1')[0] ?? null
  }

  /**
   * `session.rollback()` mid-request: the transaction's writes undone and
   * every loaded row forgotten (expired), a new transaction begun.
   */
  rollbackAll(): void {
    this.rollback()
    this.identity.clear()
    this.begin()
  }

  begin(): void {
    this.db.exec('BEGIN IMMEDIATE')
  }

  commit(): void {
    this.flush()
    this.db.exec('COMMIT')
  }

  rollback(): void {
    if (this.db.isTransaction) this.db.exec('ROLLBACK')
  }

  close(): void {
    this.rollback()
    this.db.close()
  }
}

/** A content row's bytes: its own, or the seed's file under upstream's backend/. */
export function blobOf(unit: Unit, table: string, id: string, own: unknown): Buffer | null {
  if (own instanceof Uint8Array) return Buffer.from(own)
  const row = unit.db.prepare('SELECT path FROM agentdiff_blob WHERE "table" = ? AND id = ?').get(table, id) as { path: string } | undefined
  if (row === undefined) return null
  return readFileSync(join(UPSTREAM, 'backend', row.path))
}

/**
 * Once the kit has seeded a run: each of upstream's tables copied as the
 * run's before-snapshot, as upstream's differ takes it when a run starts.
 */
export function snapshot(file: string, schema: Schema): void {
  const db = new DatabaseSync(file)
  try {
    db.exec('BEGIN')
    for (const table of Object.keys(schema.tables)) {
      db.exec(`DROP TABLE IF EXISTS "${table}_snapshot_before"`)
      db.exec(`CREATE TABLE "${table}_snapshot_before" AS SELECT * FROM "${table}"`)
    }
    db.exec('COMMIT')
  } finally {
    db.close()
  }
}

// --- Replies, as Starlette sends them ------------------------------------

/** `JSONResponse(content)`'s body: `json.dumps(..., ensure_ascii=False, separators=(",", ":"))`. */
export function jsonBody(value: unknown): Buffer {
  return Buffer.from(dumps(value as Py, { ensureAscii: false, separators: [',', ':'] }), 'utf8')
}

export const JSON_TYPE = 'application/json'
