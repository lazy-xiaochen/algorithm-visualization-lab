import type { D1Database, D1Result } from '@cloudflare/workers-types'
import { blankStudy } from '../shared/model'
import type { Learning, Study, Sync } from '../shared/model'
import type { Topic } from '../src/algorithms'

export const readStudy = (db: D1Database) => [
  db.prepare('SELECT * FROM study WHERE id=1'),
  db.prepare('SELECT * FROM progress'),
  db.prepare('SELECT * FROM exercises'),
  db.prepare('SELECT * FROM experiments ORDER BY time DESC'),
]

export function decodeStudy(results: D1Result<Record<string, unknown>>[]): Sync {
  const [head, progress, exercises, experiments] = results
  const row = head.results[0]
  const { learning, experiment } = blankStudy()
  Object.assign(learning, JSON.parse(String(row.preferences)))
  function ordered<T extends string>(table: D1Result<Record<string, unknown>>, key: string, order: string) {
    return table.results
      .filter((r) => r[order] != null)
      .sort((a, b) => Number(a[order]) - Number(b[order]))
      .map((r) => r[key] as T)
  }
  learning.complete = ordered<Topic>(progress, 'topic', 'complete')
  learning.favorites = ordered<Topic>(progress, 'topic', 'favorite')
  learning.recent = ordered<Topic>(progress, 'topic', 'recent')
  for (const p of progress.results) if (p.note != null) learning.notes[p.topic as Topic] = String(p.note)
  learning.solved = ordered(exercises, 'exercise', 'solved')
  learning.mistakes = ordered(exercises, 'exercise', 'mistake')
  learning.saved = experiments.results.map((e) => ({
    time: Number(e.time),
    name: String(e.name),
    data: JSON.parse(String(e.data)),
  }))
  return {
    learning,
    experiment: row.working_map ? JSON.parse(String(row.working_map)) : experiment,
    version: String(row.version),
  }
}

const rank = (items: string[], id: string) => (items.includes(id) ? items.indexOf(id) : null)
function records(l: Learning) {
  const courses = new Set([...l.complete, ...l.recent, ...l.favorites, ...Object.keys(l.notes)])
  return {
    progress: [...courses].map((topic) => ({
      topic,
      complete: rank(l.complete, topic),
      recent: rank(l.recent, topic),
      favorite: rank(l.favorites, topic),
      note: l.notes[topic as Topic] ?? null,
    })),
    exercises: [...new Set([...l.mistakes, ...l.solved])].map((exercise) => ({
      exercise,
      mistake: rank(l.mistakes, exercise),
      solved: rank(l.solved, exercise),
    })),
  }
}

// Only compile identifiers from these fixed internal lists. Values are always bound.
export function writeStudy(db: D1Database, value: Study, version: string) {
  const { learning: l, experiment } = value
  const { locale, dark, language } = l
  const { progress, exercises } = records(l)
  function reconcile(table: string, key: string, columns: string[], rows: unknown[]) {
    const json = JSON.stringify(rows)
    const fields = [key, ...columns]
    return [
      db
        .prepare(
          `DELETE FROM ${table} WHERE ${key} NOT IN (SELECT json_extract(value,'$.${key}') FROM json_each(?))`,
        )
        .bind(json),
      db
        .prepare(
          `INSERT INTO ${table}(${fields.join(',')})
        SELECT ${fields.map((f) => `json_extract(value,'$.${f}')`).join(',')} FROM json_each(?) WHERE true
        ON CONFLICT(${key}) DO UPDATE SET ${columns.map((c) => c + '=excluded.' + c).join(',')}
        WHERE ${columns.map((c) => c + ' IS NOT excluded.' + c).join(' OR ')}`,
        )
        .bind(json),
    ]
  }
  return [
    db
      .prepare('UPDATE study SET version=?,preferences=?,working_map=? WHERE id=1')
      .bind(version, JSON.stringify({ locale, dark, language }), JSON.stringify(experiment)),
    ...reconcile('progress', 'topic', ['recent', 'complete', 'favorite', 'note'], progress),
    ...reconcile('exercises', 'exercise', ['mistake', 'solved'], exercises),
    ...reconcile('experiments', 'time', ['name', 'data'], l.saved),
  ]
}
