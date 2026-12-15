import type { D1Database } from '@cloudflare/workers-types'
import type {
  Backup,
  Content,
  Dashboard,
  Entry,
  Feed,
  IndexItem,
  Kind,
  PublicEntry,
  Site,
} from '../shared/model'
import { decodeStudy, readStudy, writeStudy } from './study'

export const changed = (db: D1Database) =>
  db.prepare('UPDATE site SET revision=? WHERE id=1').bind(crypto.randomUUID())
export const checkRevision = (db: D1Database, revision: string) =>
  db.prepare('INSERT INTO assertions SELECT revision=? FROM site WHERE id=1').bind(revision)
export const checkStudy = (db: D1Database, version: string) =>
  db.prepare('INSERT INTO assertions SELECT version=? FROM study WHERE id=1').bind(version)
export const checkEntry = (db: D1Database, id: string, version: string) =>
  db
    .prepare('INSERT INTO assertions SELECT EXISTS(SELECT 1 FROM entries WHERE id=? AND version=?)')
    .bind(id, version)
export const updateSite = (db: D1Database, site: Site) =>
  db
    .prepare('UPDATE site SET name=?,tagline=?,revision=? WHERE id=1')
    .bind(site.name, site.tagline, crypto.randomUUID())

const visible = 'deleted=0 AND live IS NOT NULL'
const publicFields = `id,kind,created,published,
  json_set(live,'$.related',json((SELECT json_group_array(target) FROM links
    JOIN entries other ON other.id=target WHERE entry=e.id AND other.deleted=0 AND other.live IS NOT NULL)))`
function toPublic(row: Record<string, unknown>): PublicEntry {
  const { content, ...meta } = row
  return { ...JSON.parse(String(content)), ...meta }
}
export async function feed(db: D1Database, query: string): Promise<Feed> {
  // Return just the public catalogue. The full Markdown is only read on a detail request.
  let sql = `SELECT ${publicFields} AS content FROM entries e WHERE ${visible}`
  if (query)
    sql += ` AND instr(lower(json_extract(live,'$.body')||' '||json_extract(live,'$.title')||' '||
    json_extract(live,'$.summary')||' '||json_extract(live,'$.category')||' '||json_extract(live,'$.tags')),?)>0`
  sql += " ORDER BY json_extract(live,'$.day') DESC,published DESC"
  const statement =
    db.prepare(`SELECT id,kind,created,published,json_set(json_remove(content,'$.reflection','$.result'),
    '$.body','','$.summary',coalesce(nullif(json_extract(content,'$.summary'),''),substr(json_extract(content,'$.body'),1,140))) AS content
    FROM (${sql})`)
  const [site, rows] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT name,tagline FROM site'),
    query ? statement.bind(query.toLowerCase()) : statement,
  ])
  return { site: site.results[0] as Site, entries: rows.results.map(toPublic) }
}
export async function publicEntry(db: D1Database, id: string) {
  const r = await db
    .prepare(`SELECT ${publicFields} AS content FROM entries e WHERE id=? AND ${visible}`)
    .bind(id)
    .first()
  return r && toPublic(r)
}

export async function dashboard(db: D1Database): Promise<Dashboard> {
  const [config, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision,name,tagline FROM site'),
    db.prepare(`SELECT id,kind,version,updated,deleted,published,draft IS NOT NULL AS draft,
      json_extract(coalesce(draft,live),'$.title') AS title FROM entries ORDER BY updated DESC`),
  ])
  const { revision, ...site } = config.results[0]
  return {
    site: site as Site,
    revision: String(revision),
    entries: items.results.map(
      (row) => ({ ...row, deleted: !!row.deleted, draft: !!row.draft }) as IndexItem,
    ),
  }
}
export function decodeEntry(row: Record<string, unknown>): Entry {
  return {
    ...row,
    deleted: !!row.deleted,
    live: JSON.parse(String(row.live)),
    draft: JSON.parse(String(row.draft)),
  } as Entry
}
function indexLive(db: D1Database, id?: string) {
  const filter = id ? ' AND e.id=?' : ''
  const build = (table: string, key: string) => {
    const stmt =
      db.prepare(`INSERT INTO ${table} SELECT e.id,j.value FROM entries e,json_each(e.live,'$.${key}') j
      WHERE e.live IS NOT NULL${filter}`)
    return id ? stmt.bind(id) : stmt
  }
  return [
    ...(id
      ? ['links', 'tags'].map((table) => db.prepare('DELETE FROM ' + table + ' WHERE entry=?').bind(id))
      : []),
    build('links', 'related'),
    build('tags', 'tags'),
  ]
}

export async function save(
  db: D1Database,
  id: string,
  kind: Kind,
  version: string | null,
  action: 'draft' | 'publish' | 'withdraw',
  data: Content,
) {
  const next = crypto.randomUUID(),
    now = Date.now()
  const payload = JSON.stringify(data)
  const publish = action === 'publish'
  const steps = version
    ? [
        checkEntry(db, id, version),
        db
          .prepare('INSERT INTO assertions SELECT kind=? AND deleted=0 FROM entries WHERE id=?')
          .bind(kind, id),
        db
          .prepare(
            `UPDATE entries SET version=?,updated=?,draft=?${action === 'draft' ? '' : ',live=?,published=?'} WHERE id=?`,
          )
          .bind(
            next,
            now,
            publish ? null : payload,
            ...(action === 'draft' ? [] : [publish ? payload : null, publish ? now : null]),
            id,
          ),
      ]
    : [
        db
          .prepare(
            `INSERT INTO entries(id,kind,version,created,updated,live,draft,published) VALUES(?,?,?,?,?,?,?,?)`,
          )
          .bind(
            id,
            kind,
            next,
            now,
            now,
            publish ? payload : null,
            publish ? null : payload,
            publish ? now : null,
          ),
      ]
  if (data.related.length)
    steps.push(
      db
        .prepare(
          `INSERT INTO assertions SELECT count(*)=? FROM entries
      WHERE id<>? AND id IN (SELECT value FROM json_each(?))`,
        )
        .bind(data.related.length, id, JSON.stringify(data.related)),
    )
  if (action !== 'draft') steps.push(...indexLive(db, id))
  await db.batch<Record<string, unknown>>([...steps, changed(db)])
  return { id, version: next, updated: now }
}

export async function backup(db: D1Database) {
  const [config, items, ...studyRows] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision,name,tagline FROM site'),
    db.prepare('SELECT * FROM entries'),
    ...readStudy(db),
  ])
  const { revision, ...site } = config.results[0]
  const { learning, experiment } = decodeStudy(studyRows)
  const data: Backup = {
    format: 'algolab-backup-v1',
    site: site as Site,
    entries: items.results.map(decodeEntry),
    study: { learning, experiment },
  }
  return { revision, data }
}
export async function restore(db: D1Database, revision: string, data: Backup) {
  const rows = data.entries.map((e) => ({ ...e, version: crypto.randomUUID() }))
  const insert = db
    .prepare(
      `INSERT INTO entries(id,kind,version,created,updated,deleted,live,draft,published)
    SELECT value->>'id',value->>'kind',value->>'version',value->>'created',value->>'updated',value->>'deleted',
      value->>'live',value->>'draft',value->>'published' FROM json_each(?)`,
    )
    .bind(JSON.stringify(rows))
  await db.batch<Record<string, unknown>>([
    checkRevision(db, revision),
    db.prepare('DELETE FROM entries'),
    insert,
    ...indexLive(db),
    ...writeStudy(db, data.study, crypto.randomUUID()),
    updateSite(db, data.site),
  ])
}
