import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'offline-lab',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = Object.keys(bundle).filter(file => file.startsWith('assets/'))
        const revision = files.join('-')
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `
const prefix = 'algorithm-lab:' + self.registration.scope + ':'
const version = prefix + ${JSON.stringify(revision)}
const files = ${JSON.stringify(['index.html', 'favicon.svg', ...files])}
const entry = new URL('index.html', self.registration.scope).href
const urls = new Set(files.map(file => new URL(file, self.registration.scope).href))
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
  )).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.hash = ''
  if (event.request.mode === 'navigate') url.search = ''
  const key = url.href === self.registration.scope ? entry : url.href
  if (!urls.has(key)) return
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(key)) || fetch(event.request)
  ))
})
`,
        })
      },
    },
  ],
  base: './',
})
