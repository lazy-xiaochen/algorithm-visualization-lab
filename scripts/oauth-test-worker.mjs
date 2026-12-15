// Entry point only for the isolated Wrangler integration test. No outbound requests.
import app from '../worker/index'

const site = 'https://oauth.test'
globalThis.fetch = async (url, init) => {
  // Keep workerd's own validation of RequestInit (including redirect mode).
  const request = new Request(url, init)
  if (request.redirect !== 'manual') throw Error('Unsafe redirect policy')
  if (request.url === 'https://github.com/login/oauth/access_token') {
    const body = new URLSearchParams(await request.text())
    if (
      request.method !== 'POST' ||
      body.get('redirect_uri') !== site + '/api/auth/callback' ||
      body.get('client_id') !== 'fixture' ||
      body.get('client_secret') !== 'fixture' ||
      body.get('code_verifier')?.length !== 43
    ) throw Error('Invalid token request')
    const code = body.get('code')
    if (code === 'invalid') return Response.json({ error: 'incorrect_client_credentials' })
    if (code === 'redirect') return Response.redirect('https://other.invalid/')
    return Response.json({ access_token: code, scope: code === 'extra' ? 'repo' : '' })
  }
  if (request.url === 'https://api.github.com/user') {
    const auth = request.headers.get('Authorization')
    if (auth === 'Bearer blocked') return new Response(null, { status: 403 })
    if (auth === 'Bearer owner') return Response.json({ id: 123 })
    return Response.json({ id: 456 })
  }
  throw Error('Unexpected outbound request')
}

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url)
    return app.fetch(new Request(site + url.pathname + url.search, request), {
      DB: env.DB,
      SITE_ORIGIN: site,
      OWNER_ID: '123',
      GITHUB_CLIENT_ID: 'fixture',
      GITHUB_CLIENT_SECRET: 'fixture',
    }, ctx)
  },
}
