import { createHash, randomUUID, randomBytes } from 'node:crypto'
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as pause } from 'node:timers/promises'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'

const socket = createServer().listen(0, '127.0.0.1')
await once(socket, 'listening')
const port = socket.address().port
socket.close()
const origin = 'http://127.0.0.1:' + port
const key = randomBytes(32).toString('hex')
mkdirSync('.wrangler', { recursive: true })
const dir = mkdtempSync('.wrangler/test-').replaceAll('\\', '/')
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
config.main = '../../worker/local.ts'
config.assets.directory = '../../dist'
config.vars.SITE_ORIGIN = origin
config.d1_databases[0].migrations_dir = '../../migrations'
config.d1_databases[0].database_id = randomUUID()
writeFileSync(dir + '/wrangler.json', JSON.stringify(config))
writeFileSync(dir + '/.dev.vars', 'LOCAL_KEY=' + key)
const cli = 'node_modules/wrangler/wrangler-dist/cli.js'
const args = ['--local', '--config', dir + '/wrangler.json', '--persist-to', dir + '/data']
const env = { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' }
for (let i = 0; i < 2; i++)
  execFileSync(process.execPath, [cli, 'd1', 'migrations', 'apply', 'DB', ...args], {
    env,
    windowsHide: true,
  })
console.log('PASS migrations + repeat apply in isolated local D1')
let server
async function start() {
  server = spawn(
    process.execPath,
    [cli, 'dev', ...args, '--ip', '127.0.0.1', '--port', String(port), '--log-level', 'error'],
    { env, windowsHide: true, stdio: ['ignore', 'inherit', 'inherit'] },
  )
  for (let i = 0; i < 120; i++) {
    if (server.exitCode != null) throw Error('Wrangler stopped')
    try {
      if ((await fetch(origin + '/api/session')).ok) return
    } catch {}
    await pause(250)
  }
  throw Error('Wrangler startup timeout')
}
async function stop() {
  if (server?.exitCode === null) {
    const exit = once(server, 'exit')
    server.kill()
    await exit
    await pause(500)
  }
}

let cookie = ''
async function api(path, method = 'GET', data, status = 200, auth = true, source = origin) {
  const res = await fetch(origin + '/api/' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Lab-Request': '1',
      Origin: source,
      Cookie: auth ? cookie : '',
    },
    body: JSON.stringify(data),
  })
  const result = await res.json()
  assert.equal(res.status, status, [method, path, status, res.status, result.error].join(' '))
  assert.match(res.headers.get('cache-control') || '', /no-store/)
  if (path === 'local' && res.ok) {
    const set = res.headers.get('set-cookie')
    for (const s of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(set.includes(s))
    cookie = set.split(';')[0]
  }
  return result.data
}

try {
  await start()
  const id = randomUUID(),
    path = 'admin/entries/' + id
  await api('admin/index', 'GET', undefined, 401)
  await api(path, 'PUT', {}, 401)
  await api('local', 'POST', { key: 'invalid' }, 403)
  await api('local', 'POST', { key })
  await api('admin/study', 'PUT', {}, 403, true, 'https://other.invalid')
  const entry = {
    title: 'D1 check',
    body: 'private body',
    day: '2026-01-01',
    tags: ['one'],
    category: '',
    summary: '',
    related: [],
    pinned: true,
    featured: true,
    archived: false,
    course: 'bfs',
    stack: '',
    repo: '',
    cover: '',
    demo: '',
    status: '',
    goals: '',
    interests: '',
    focus: '',
    complexity: '',
    result: '',
    reflection: '',
  }
  const write = (version, content = entry, action = 'draft', status = 200) =>
    api(path, 'PUT', { kind: 'articles', version, action, content }, status)
  await write(null, { ...entry, repo: 'javascript:test' }, 'draft', 400)
  const draft = await write(null)
  assert.equal((await api('public')).entries.length, 0)
  await api('public/' + id, 'GET', undefined, 404)
  const pub = await write(draft.version, { ...entry, body: 'public code' }, 'publish')
  await write(draft.version, entry, 'draft', 409)
  const edited = await write(pub.version)
  await write(edited.version, { ...entry, related: [randomUUID()] }, 'publish', 409)
  assert.equal(
    (await api(path)).version,
    edited.version,
    'D1 must roll back a failed related entry assertion',
  )
  assert.equal((await api('public/' + id)).body, 'public code')
  assert.equal((await api('public?q=code')).entries.length, 1)
  assert.equal((await api('public?q=private')).entries.length, 0)
  assert.equal((await api(path)).draft.body, entry.body)
  const other = randomUUID()
  const series = await api('admin/entries/' + other, 'PUT', {
    kind: 'series',
    version: null,
    action: 'publish',
    content: { ...entry, related: [id] },
  })
  assert.deepEqual((await api('public/' + other)).related, [id])
  await api(path, 'DELETE', { version: edited.version })
  assert.deepEqual((await api('public/' + other)).related, [])
  await api(path + '/recover', 'POST', { version: (await api(path)).version })
  assert.deepEqual((await api('public/' + other)).related, [id])
  await api('admin/entries/' + other, 'PUT', {
    kind: 'series',
    version: series.version,
    action: 'withdraw',
    content: entry,
  })
  assert.equal((await api('public')).entries.length, 1)
  console.log('PASS session, CSRF, validation, draft isolation, search, version checks, links, trash')
  const { version, learning, experiment } = (await api('session')).study
  Object.assign(learning, {
    complete: ['bfs'],
    notes: { bfs: '跨设备' },
    favorites: ['dfs'],
    recent: ['dfs', 'bfs'],
    mistakes: ['quiz/bfs'],
    solved: ['challenge/0'],
    saved: [{ name: 'grid', data: experiment, time: 123 }],
  })
  const study = { learning, experiment }
  await api('admin/study', 'PUT', { version, study })
  await api('admin/study', 'PUT', { version, study }, 409)
  await api('admin/study', 'PUT', { version, study: { learning, experiment: {} } }, 400)
  const backup = await api('admin/backup')
  assert.deepEqual(backup.data.study, study)
  await api('admin/site', 'PUT', { revision: backup.revision, site: { name: 'after', tagline: '' } })
  await api('admin/restore', 'POST', backup, 409)
  const revision = (await api('admin/index')).revision
  await api('admin/restore', 'POST', { revision, data: { ...backup.data, entries: [{}, {}] } }, 400)
  assert.equal((await api('public')).site.name, 'after')
  await api('admin/restore', 'POST', { revision, data: backup.data })
  await stop()
  await start()
  assert.equal((await api('public')).site.name, backup.data.site.name)
  assert.equal((await api('public/' + id)).body, 'public code')
  assert.equal((await api(path)).draft.body, entry.body)
  assert.deepEqual((await api('admin/backup')).data.study, study)
  for (const kind of ['about', 'practice', 'projects', 'notes', 'timeline']) {
    const target = kind === 'about' ? 'about' : randomUUID()
    const content = { ...entry, title: kind, related: [id], focus: 'test', pinned: false, featured: false }
    const posted = await api('admin/entries/' + target, 'PUT', { kind, content, action: 'publish', version: null })
    const detail = await api('public/' + target)
    assert.equal(detail.kind, kind)
    assert.deepEqual(detail.related, [id])
    await api('admin/entries/' + target, 'DELETE', { version: posted.version })
    await api('public/' + target, 'GET', undefined, 404)
  }
  console.log('PASS profile, practice, projects, journal and milestone publication')
  await api('logout', 'POST', {})
  await api('admin/backup', 'GET', undefined, 401)
  assert.equal((await api('session')).study, undefined)
  await api('admin/index', 'GET', undefined, 401)
  await api('admin/restore', 'POST', {}, 401)
  await api('admin/site', 'PUT', {}, 401)
  await api('admin/study', 'PUT', {}, 401)
  await api('auth/github', 'GET', undefined, 503)
  console.log('PASS progress, experiments, backup, restore, restart persistence and logout')
  if (!process.argv.includes('--api-only'))
    await (await import('./browser.mjs')).verifyBrowser(origin, key, dir)
  // Change only the isolated test database's binding. A valid token for the old owner must be rejected.
  await api('local', 'POST', { key })
  await stop()
  const runSql = (sql) =>
    execFileSync(process.execPath, [cli, 'd1', 'execute', 'DB', ...args, '--command', sql], {
      env,
      windowsHide: true,
    })
  runSql('UPDATE sessions SET expires=0')
  await start()
  await api('admin/index', 'GET', undefined, 401)
  await api('local', 'POST', { key })
  await stop()
  runSql("UPDATE owner SET github_id='other' WHERE id=1")
  await start()
  await api('admin/index', 'GET', undefined, 401)
  await api('local', 'POST', { key }, 409)
  console.log('PASS expiration and changed owner binding')
  await stop()
  config.main = '../../scripts/oauth-test-worker.mjs'
  config.d1_databases[0].database_id = randomUUID()
  writeFileSync(dir + '/wrangler.json', JSON.stringify(config))
  execFileSync(process.execPath, [cli, 'd1', 'migrations', 'apply', 'DB', ...args], {
    env,
    windowsHide: true,
  })
  await start()
  await verifyOAuth()
} finally {
  await stop()
}

async function verifyOAuth() {
  const auth = (path, Cookie = '') =>
    fetch(origin + '/api/auth/' + path, { redirect: 'manual', headers: { Cookie } })
  async function begin() {
    const res = await auth('github')
    assert.equal(res.status, 302)
    const args = new URL(res.headers.get('location')).searchParams
    assert.equal(args.get('redirect_uri'), 'https://oauth.test/api/auth/callback')
    assert.equal(args.get('scope'), '')
    const flow = res.headers.get('set-cookie').split(';')[0]
    assert.ok(flow.startsWith('__Host-flow=' + args.get('state') + '.'))
    const challenge = createHash('sha256').update(flow.split('.')[1]).digest('base64url')
    assert.equal(args.get('code_challenge'), challenge)
    return (code, value = flow) => auth('callback?state=' + args.get('state') + '&code=' + code, value)
  }
  const callback = await begin()
  const success = await callback('owner')
  assert.equal(success.headers.get('location'), '/#admin')
  const session = (res) => res.headers.getSetCookie().find((s) => s.startsWith('__Host-lab='))
  cookie = session(success).split(';')[0]
  assert.equal((await api('session')).owner, true)
  function denied(response, reason) {
    assert.equal(response.headers.get('location'), '/#admin/denied/' + reason)
    assert.ok(!session(response))
  }
  denied(await callback('owner'), 'state')
  denied(await (await begin())('owner', ''), 'cookie')
  for (const [code, reason] of [
    ['other', 'account'], ['invalid', 'client'], ['redirect', 'token'],
    ['extra', 'scope'], ['blocked', 'profile'],
  ]) denied(await (await begin())(code), reason)
  console.log('PASS OAuth PKCE, session, state replay, cookie, owner, client, redirect, scope and profile')
}
