import { it, expect } from 'vitest'
import { blankStudy, contentSchema, emptyContent, legacySchema, studySchema } from '../shared/model'
import { mergeStudy } from '../shared/merge'

it('accepts v1 exported study and refuses invalid progress or maps', () => {
  const src = blankStudy()
  const file = { ...src, format: 'algolab-learning-v1' }
  expect(legacySchema.parse(file)).toEqual(file)
  expect(legacySchema.safeParse({ ...file, experiment: { ...src.experiment, tiles: 'bad' } }).success).toBe(
    false,
  )
  expect(
    legacySchema.safeParse({ ...file, learning: { ...src.learning, complete: ['unknown'] } }).success,
  ).toBe(false)
  expect(
    legacySchema.safeParse({ ...file, learning: { ...src.learning, notes: { unknown: 'x' } } }).success,
  ).toBe(false)
  expect(
    legacySchema.safeParse({ ...file, learning: { ...src.learning, solved: ['quiz/dfs', 'quiz/dfs'] } })
      .success,
  ).toBe(false)
})
it('preserves progress on merge, reports collisions and is repeatable', () => {
  const cloud = blankStudy(),
    incoming = blankStudy()
  cloud.learning.complete = ['dfs']
  cloud.learning.notes = { dfs: 'original' }
  cloud.learning.saved = [{ name: 'cloud', time: 1, data: cloud.experiment }]
  incoming.learning.complete = ['bfs', 'dfs']
  incoming.learning.notes = { dfs: 'edit', bfs: 'hello' }
  incoming.learning.saved = [{ name: 'local', time: 1, data: cloud.experiment }]
  incoming.experiment.algorithm = 'astar'
  const merged = mergeStudy(cloud, incoming)
  expect(merged.conflicts).toBe(2)
  expect(merged.duplicates).toBe(1)
  expect(merged.next.learning.complete).toEqual(['dfs', 'bfs'])
  expect(merged.next.learning.notes.dfs).toBe('original')
  expect(merged.next.experiment.algorithm).toBe('bfs')
  expect(mergeStudy(merged.next, incoming).next).toEqual(merged.next)
  const preferred = mergeStudy(cloud, incoming, true, true)
  expect(preferred.replaced).toBe(3)
  expect(preferred.next.learning.saved[0].name).toBe('local')
  expect(preferred.next.learning.notes.dfs).toBe('edit')
  expect(mergeStudy(preferred.next, incoming, true, true).next).toEqual(preferred.next)
  expect(cloud.learning.notes.dfs).toBe('original')
  expect(studySchema.parse(preferred.next)).toEqual(preferred.next)
})
it('validates structured links, tags and dates server-side', () => {
  const base = emptyContent()
  for (const bad of [
    { repo: 'javascript:bad' },
    { cover: 'data:bad' },
    { day: '2025-02-29' },
    { tags: ['a', 'a'] },
    { course: 'invalid' },
  ])
    expect(contentSchema.safeParse({ ...base, ...bad }).success).toBe(false)
  expect(contentSchema.parse({ ...base, day: '2024-02-29', repo: 'https://github.com/' }).repo).toBe(
    'https://github.com/',
  )
})
