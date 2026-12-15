import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  define: { __PAGES__: JSON.stringify(mode === 'pages') },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.dev.vars*', '**/.wrangler/**',
        '**/wrangler.production.json', '**/backup*.{sql,json}', '**/learning*.json',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (outgoing, incoming) => {
            if (incoming.headers.origin === 'http://127.0.0.1:5173')
              outgoing.setHeader('Origin', 'http://127.0.0.1:8787')
          })
        },
      },
    },
  },
  plugins: [
    react(),
    {
      name: 'offline-lab',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = Object.keys(bundle).filter(
          (file) => file.startsWith('assets/') && !file.startsWith('assets/Admin-'),
        )
        const revision = files.join('-')
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `
const prefix = 'algorithm-lab:' + self.registration.scope + ':'
const version = prefix + 'scope-v2:' + ${JSON.stringify(revision)}
const files = ${JSON.stringify(['./', 'favicon.svg', ...files])}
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
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  url.hash = ''
  if (event.request.mode === 'navigate') url.search = ''
  const key = url.href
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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/katex/')) return 'math'
          if (id.includes('/node_modules/highlight.js/')) return 'syntax'
        },
      },
    },
  },
  base: './',
}))
