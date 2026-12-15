// Separate loopback-only Wrangler entry. Production builds use index.ts directly.
import app from './index'
import { openSession, ok, Problem, throttle, hash } from './auth'

app.post('/api/local', async (c) => {
  if (c.env.OWNER_ID !== 'local' || new URL(c.req.url).hostname !== '127.0.0.1')
    throw new Problem(404, '不可用')
  await throttle(c)
  const secret = (c.env as { LOCAL_KEY?: string }).LOCAL_KEY
  const key = (await c.req.json<{ key?: string }>())?.key
  if (!secret || secret.length < 48 || typeof key !== 'string' || (await hash(key)) !== (await hash(secret)))
    throw new Problem(403, '本地密钥无效')
  await openSession(c, 'local')
  return ok(c, true)
})
export default app
