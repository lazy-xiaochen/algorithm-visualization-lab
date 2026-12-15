import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import {
  backupSchema,
  contentSchema,
  idSchema,
  kinds,
  siteSchema,
  studySchema,
  versionSchema,
} from '../shared/model'
import { authorized, authRoutes, configured, ok, Problem } from './auth'
import type { Env, RequestContext } from './auth'
import {
  backup,
  changed,
  checkEntry,
  checkRevision,
  checkStudy,
  dashboard,
  decodeEntry,
  feed,
  publicEntry,
  restore,
  save,
  updateSite,
} from './db'
import { decodeStudy, readStudy, writeStudy } from './study'

const app = new Hono<Env>()
app.use('*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  if (!['GET', 'HEAD'].includes(c.req.method)) {
    const origin = c.req.header('Origin')
    if (
      !origin ||
      origin !== c.env.SITE_ORIGIN ||
      origin !== new URL(c.req.url).origin ||
      c.req.header('X-Lab-Request') !== '1' ||
      c.req.header('Content-Type')?.split(';')[0] !== 'application/json'
    ) {
      throw new Problem(403, '请求来源无效')
    }
  }
  await next()
})
app.use(
  '*',
  bodyLimit({
    maxSize: 1800000,
    onError: () => {
      throw new Problem(413, '超过 1.8 MB，请使用 SQL 备份或缩小文件')
    },
  }),
)
app.onError((err, c) => {
  let error = new Problem(503, '服务暂不可用，请重试并检查 D1 配置及免费额度')
  if (err instanceof Problem) error = err
  else if (err instanceof z.ZodError)
    error = new Problem(400, '请检查格式、长度和关联字段 ' + err.issues[0]?.path.join('.'))
  else if (err instanceof SyntaxError) error = new Problem(400, 'JSON 无效')
  else if (
    /version_match|UNIQUE constraint failed: entries|FOREIGN KEY constraint|CHECK constraint/i.test(
      err.message,
    )
  )
    error = new Problem(409, '数据已变化或关联无效。请保留本地副本并重新载入')
  return c.json({ error: error.message }, error.status)
})
app.notFound((c) => c.json({ error: '未找到接口' }, 404))
authRoutes(app)
app.get('/api/session', async (c) => {
  const owner = await authorized(c)
  const login = configured(c) ? 'github' : c.env.OWNER_ID === 'local' ? 'local' : 'disabled'
  const study = owner
    ? decodeStudy(await c.env.DB.batch<Record<string, unknown>>(readStudy(c.env.DB)))
    : undefined
  return ok(c, { owner, login, study })
})
app.get('/api/public', async (c) =>
  ok(
    c,
    await feed(
      c.env.DB,
      z
        .string()
        .max(120)
        .parse(c.req.query('q') ?? ''),
    ),
  ),
)
app.get('/api/public/:id', async (c) => {
  const entry = await publicEntry(c.env.DB, idSchema.parse(c.req.param('id')))
  if (!entry) throw new Problem(404, '内容不存在或未公开')
  return ok(c, entry)
})

const admin = new Hono<Env>()
admin.use('*', async (c, next) => {
  if (!(await authorized(c))) throw new Problem(401, '请重新登录站长账号')
  await next()
})
admin.get('/index', async (c) => ok(c, await dashboard(c.env.DB)))
admin.get('/study/version', async (c) =>
  ok(c, await c.env.DB.prepare('SELECT version FROM study WHERE id=1').first('version')),
)
admin.get('/entries/:id', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM entries WHERE id=?')
    .bind(idSchema.parse(c.req.param('id')))
    .first()
  if (!row) throw new Problem(404, '记录不存在')
  return ok(c, decodeEntry(row))
})
admin.put('/entries/:id', async (c) => {
  const id = idSchema.parse(c.req.param('id'))
  const { kind, version, action, content } = z
    .strictObject({
      kind: z.enum(kinds),
      version: versionSchema.nullable(),
      action: z.enum(['draft', 'publish', 'withdraw']),
      content: contentSchema,
    })
    .parse(await c.req.json())
  if (
    (id === 'about') !== (kind === 'about') ||
    content.related.includes(id) ||
    (action === 'publish' && !content.title.trim())
  )
    throw new Problem(400, '请检查标题和关联')
  return ok(c, await save(c.env.DB, id, kind, version, action, content))
})
async function trash(c: RequestContext, deleted: number) {
  const db = c.env.DB
  const id = idSchema.parse(c.req.param('id'))
  const { version } = z.strictObject({ version: versionSchema }).parse(await c.req.json())
  await db.batch([
    checkEntry(db, id, version),
    db
      .prepare('UPDATE entries SET deleted=?,version=?,updated=? WHERE id=?')
      .bind(deleted, crypto.randomUUID(), Date.now(), id),
    changed(db),
  ])
  return ok(c, true)
}
admin.delete('/entries/:id', (c) => trash(c, 1))
admin.post('/entries/:id/recover', (c) => trash(c, 0))
admin.put('/site', async (c) => {
  const { site, revision } = z
    .strictObject({ site: siteSchema, revision: versionSchema })
    .parse(await c.req.json())
  await c.env.DB.batch([checkRevision(c.env.DB, revision), updateSite(c.env.DB, site)])
  return ok(c, true)
})
admin.put('/study', async (c) => {
  const { study, version } = z
    .strictObject({ study: studySchema, version: versionSchema })
    .parse(await c.req.json())
  const next = crypto.randomUUID(),
    db = c.env.DB
  await db.batch([checkStudy(db, version), ...writeStudy(db, study, next), changed(db)])
  return ok(c, { version: next })
})
admin.get('/backup', async (c) => ok(c, await backup(c.env.DB)))
admin.post('/restore', async (c) => {
  const { revision, data } = z
    .strictObject({ revision: versionSchema, data: backupSchema })
    .parse(await c.req.json())
  await restore(c.env.DB, revision, data)
  return ok(c, true)
})
app.route('/api/admin', admin)
export default app
