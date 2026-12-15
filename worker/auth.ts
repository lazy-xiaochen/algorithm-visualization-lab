import type { D1Database } from '@cloudflare/workers-types'
import type { Context, Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { z } from 'zod'
import type { LoginFailure } from '../shared/login'
export type Env = {
  Bindings: {
    DB: D1Database
    SITE_ORIGIN: string
    OWNER_ID: string
    GITHUB_CLIENT_ID?: string
    GITHUB_CLIENT_SECRET?: string
  }
}
export type RequestContext = Context<Env>
export class Problem extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 503,
    message: string,
  ) {
    super(message)
  }
}
export function ok<T>(c: RequestContext, data: T) {
  return c.json({ data })
}

const session = '__Host-lab'
const flow = '__Host-flow'
const cookie = { httpOnly: true, secure: true, path: '/', sameSite: 'Lax' } as const
const ttl = 7 * 86400
const base64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const random = () => base64(crypto.getRandomValues(new Uint8Array(32)))
export async function hash(value: string) {
  return base64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}
export async function authorized(c: RequestContext) {
  const token = getCookie(c, session)
  if (!token || !c.env.OWNER_ID) return false
  return !!(await c.env.DB.prepare(
    `SELECT 1 FROM sessions JOIN owner ON owner_id=owner.id
    WHERE digest=? AND expires>? AND github_id=?`,
  )
    .bind(await hash(token), Date.now(), c.env.OWNER_ID)
    .first())
}
export async function throttle(c: RequestContext) {
  const now = Date.now()
  const bucket = await hash((c.req.header('CF-Connecting-IP') ?? 'local') + '-' + Math.floor(now / 600000))
  const db = c.env.DB
  const row = await db
    .prepare(
      `INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1
    WHERE hits<16 RETURNING hits`,
    )
    .bind(bucket, now + 600000)
    .first()
  if (!row) throw new Problem(429, '登录尝试过多，请稍后再试')
  await db.batch(
    ['oauth', 'sessions', 'attempts'].map((t) =>
      db.prepare('DELETE FROM ' + t + ' WHERE expires<=?').bind(now),
    ),
  )
}
export async function openSession(c: RequestContext, verifiedId: string) {
  if (!verifiedId || verifiedId !== c.env.OWNER_ID) throw new Problem(403, '无站长权限')
  const db = c.env.DB
  const token = random()
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO owner VALUES(1,?)').bind(verifiedId),
    db.prepare('INSERT INTO assertions SELECT github_id=? FROM owner WHERE id=1').bind(verifiedId),
    db.prepare('INSERT INTO sessions VALUES(?,1,?)').bind(await hash(token), Date.now() + ttl * 1000),
  ])
  setCookie(c, session, token, { ...cookie, maxAge: ttl })
}
export function configured(c: RequestContext) {
  return !!(
    c.env.GITHUB_CLIENT_ID &&
    c.env.GITHUB_CLIENT_SECRET &&
    /^\d+$/.test(c.env.OWNER_ID) &&
    c.env.SITE_ORIGIN?.startsWith('https://') &&
    new URL(c.req.url).origin === c.env.SITE_ORIGIN
  )
}
export function authRoutes(app: Hono<Env>) {
  app.post('/api/logout', async (c) => {
    const token = getCookie(c, session)
    if (token)
      await c.env.DB.prepare('DELETE FROM sessions WHERE digest=?')
        .bind(await hash(token))
        .run()
    deleteCookie(c, session, cookie)
    return ok(c, true)
  })
  app.get('/api/auth/github', async (c) => {
    if (!configured(c)) throw new Problem(503, '请先配置 GitHub OAuth')
    await throttle(c)
    const state = random(),
      verifier = random()
    await c.env.DB.prepare('INSERT INTO oauth VALUES(?,?)')
      .bind(await hash(state + verifier), Date.now() + 600000)
      .run()
    setCookie(c, flow, state + '.' + verifier, { ...cookie, maxAge: 600 })
    const args = new URLSearchParams({
      client_id: c.env.GITHUB_CLIENT_ID!,
      state,
      redirect_uri: c.env.SITE_ORIGIN + '/api/auth/callback',
      scope: '',
      code_challenge: await hash(verifier),
      code_challenge_method: 'S256',
    })
    return c.redirect('https://github.com/login/oauth/authorize?' + args)
  })
  app.get('/api/auth/callback', async (c) => {
    const [expected, verifier] = (getCookie(c, flow) ?? '').split('.')
    deleteCookie(c, flow, cookie)
    const { code, state, error } = c.req.query()
    const fail = (reason: LoginFailure) => c.redirect('/#admin/denied/' + reason)
    if (!configured(c)) return fail('config')
    if (!verifier) return fail('cookie')
    if (!state || state !== expected) return fail('state')
    let stage: LoginFailure = 'storage'
    try {
      const consumed = await c.env.DB.prepare(
        'DELETE FROM oauth WHERE digest=? AND expires>? RETURNING expires',
      )
        .bind(await hash(state + verifier), Date.now())
        .first()
      if (!consumed) return fail('state')
      if (error === 'access_denied') return fail('cancel')
      if (error || !code || code.length > 512) return fail('code')

      stage = 'token'
      const headers = { Accept: 'application/json', 'User-Agent': 'Algorithm-Visualization-Lab' }
      // This workerd compatibility date rejects redirect: 'error'. Reject 3xx without following.
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers,
        redirect: 'manual',
        body: new URLSearchParams({
          client_id: c.env.GITHUB_CLIENT_ID!,
          client_secret: c.env.GITHUB_CLIENT_SECRET!,
          code,
          redirect_uri: c.env.SITE_ORIGIN + '/api/auth/callback',
          code_verifier: verifier,
        }),
      })
      if (response.status >= 300 && response.status < 400) return fail('token')
      const token = z.object({
        error: z.string().optional(),
        access_token: z.string().min(1).optional(),
        scope: z.string().optional(),
      }).parse(await response.json())
      if (token.error === 'incorrect_client_credentials') return fail('client')
      if (token.error === 'redirect_uri_mismatch') return fail('redirect')
      if (token.error === 'bad_verification_code') return fail('code')
      if (!response.ok || token.error || !token.access_token) return fail('token')
      if (token.scope) return fail('scope')

      stage = 'profile'
      const profile = await fetch('https://api.github.com/user', {
        redirect: 'manual',
        headers: {
          ...headers,
          Authorization: 'Bearer ' + token.access_token,
        },
      })
      if (!profile.ok) return fail('profile')
      const { id } = z.object({ id: z.int().positive() }).parse(await profile.json())
      if (String(id) !== c.env.OWNER_ID) return fail('account')
      stage = 'storage'
      await openSession(c, String(id))
      return c.redirect('/#admin')
    } catch {
      return fail(stage)
    }
  })
}
