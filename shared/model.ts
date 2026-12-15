import { z } from 'zod'
import { topics } from '../src/algorithms'
import { languages } from '../src/code'
import { initialExperiment, parseExperiment, serialize } from '../src/core/experiment'

export const kinds = ['notes', 'articles', 'practice', 'series', 'timeline', 'projects', 'about'] as const
export type Kind = (typeof kinds)[number]
export const idSchema = z.union([z.uuid(), z.literal('about')])
export const versionSchema = z.union([z.uuid(), z.literal('initial')])
const url = z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(2048)])
const unique = (a: unknown[]) => new Set(a).size === a.length
const label = z.string().trim().min(1).max(60)
const topic = z.enum(topics)
export const contentSchema = z.strictObject({
  title: z.string().max(180),
  body: z.string().max(100000),
  summary: z.string().max(600),
  category: z.string().max(60),
  tags: z.array(label).max(25).refine(unique),
  day: z.iso.date(),
  pinned: z.boolean(),
  featured: z.boolean(),
  archived: z.boolean(),
  related: z.array(idSchema).max(150).refine(unique),
  course: z.union([topic, z.literal('')]),
  repo: url,
  demo: url,
  cover: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(2048)]),
  stack: z.string().max(200),
  status: z.string().max(80),
  focus: z.string().max(240),
  interests: z.string().max(240),
  goals: z.string().max(400),
  complexity: z.string().max(200),
  result: z.string().max(1500),
  reflection: z.string().max(3000),
})
export type Content = z.infer<typeof contentSchema>
export function emptyContent(): Content {
  const now = new Date()
  return {
    title: '',
    body: '',
    summary: '',
    category: '',
    tags: [],
    day: new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
    pinned: false,
    featured: false,
    archived: false,
    related: [],
    course: '',
    repo: '',
    demo: '',
    cover: '',
    stack: '',
    status: '',
    focus: '',
    interests: '',
    goals: '',
    complexity: '',
    result: '',
    reflection: '',
  }
}
export const siteSchema = z.strictObject({
  name: z.string().trim().min(1).max(36),
  tagline: z.string().max(200),
})
export type Site = z.infer<typeof siteSchema>
export const entrySchema = z
  .strictObject({
    id: idSchema,
    kind: z.enum(kinds),
    version: versionSchema,
    created: z.int().positive(),
    updated: z.int().positive(),
    published: z.int().positive().nullable(),
    deleted: z.boolean(),
    live: contentSchema.nullable(),
    draft: contentSchema.nullable(),
  })
  .refine(
    (e) =>
      (e.kind === 'about') === (e.id === 'about') &&
      !!(e.live || e.draft) &&
      !!e.live === !!e.published &&
      (!e.live || e.live.title.trim().length > 0),
  )
export type Entry = z.infer<typeof entrySchema>
export interface PublicEntry extends Content {
  id: string
  kind: Kind
  created: number
  published: number
}
export interface Feed {
  site: Site
  entries: PublicEntry[]
}
export interface IndexItem {
  id: string
  kind: Kind
  title: string
  updated: number
  deleted: boolean
  draft: boolean
  published: number | null
  version: string
}
export interface Dashboard {
  site: Site
  revision: string
  entries: IndexItem[]
}

const map = z.unknown().transform((value, ctx) => {
  try {
    return serialize(parseExperiment(value))
  } catch {
    ctx.addIssue({ code: 'custom', message: '地图格式错误' })
    return z.NEVER
  }
})
const exercise = z
  .string()
  .max(60)
  .refine(
    (value) =>
      topics.some((t) => value === 'quiz/' + t) ||
      /^(predict\/(bfs|dfs|astar|dijkstra)(\/\d{1,2})?|challenge\/[0-2])$/.test(value),
  )
const orderedTopics = z.array(topic).max(topics.length).refine(unique)
export const learningSchema = z.strictObject({
  locale: z.enum(['zh', 'en']),
  dark: z.boolean(),
  language: z.enum(languages),
  recent: orderedTopics,
  complete: orderedTopics,
  favorites: orderedTopics,
  mistakes: z.array(exercise).max(500).refine(unique),
  solved: z.array(exercise).max(500).refine(unique),
  notes: z.partialRecord(topic, z.string().max(5000)),
  saved: z
    .array(z.strictObject({ time: z.int().positive(), name: label, data: map }))
    .max(500)
    .refine((rows) => unique(rows.map((r) => r.time))),
})
export type Learning = z.infer<typeof learningSchema>
export const studySchema = z.strictObject({ learning: learningSchema, experiment: map })
export type Study = z.infer<typeof studySchema>
export interface Sync extends Study {
  version: string
}
export const legacySchema = studySchema.extend({ format: z.literal('algolab-learning-v1') })
export const backupSchema = z
  .strictObject({
    format: z.literal('algolab-backup-v1'),
    site: siteSchema,
    study: studySchema,
    entries: z.array(entrySchema),
  })
  .refine((b) => {
    const ids = new Set(b.entries.map((e) => e.id))
    return (
      ids.size === b.entries.length &&
      b.entries.every((e) =>
        [e.live, e.draft].every((s) => !s || s.related.every((id) => id !== e.id && ids.has(id))),
      )
    )
  })
export type Backup = z.infer<typeof backupSchema>
export const blankStudy = (): Study => ({
  learning: {
    locale: 'zh',
    dark: false,
    language: 'Python',
    recent: [],
    complete: [],
    favorites: [],
    mistakes: [],
    solved: [],
    notes: {},
    saved: [],
  },
  experiment: serialize(initialExperiment()),
})
export type Login = 'github' | 'local' | 'disabled'
export interface Session {
  owner: boolean
  login: Login
  study?: Sync
}
