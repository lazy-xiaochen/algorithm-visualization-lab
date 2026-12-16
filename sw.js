
const prefix = 'algorithm-lab:' + self.registration.scope + ':'
const version = prefix + "assets/index-Cd1YV7WT.css-assets/index-CDYUfQts.js-assets/DebuggerPage-B94X8ed0.js-assets/StudioPage-CcrEb6D9.js-assets/plus-27teNnWn.js-assets/EmbedPlayer-Csa1lbqZ.js-assets/SceneSvg-CPZWKJLD.js-assets/interpreter-CweaJvpX.js-assets/execute-DJjmf58C.js-assets/worker-EIjc4Kcg.js-assets/worker-SO0KQdBX.js-assets/worker-DSwiBizv.js"
const files = ["index.html","favicon.svg","assets/index-Cd1YV7WT.css","assets/index-CDYUfQts.js","assets/DebuggerPage-B94X8ed0.js","assets/StudioPage-CcrEb6D9.js","assets/plus-27teNnWn.js","assets/EmbedPlayer-Csa1lbqZ.js","assets/SceneSvg-CPZWKJLD.js","assets/interpreter-CweaJvpX.js","assets/execute-DJjmf58C.js","assets/worker-EIjc4Kcg.js","assets/worker-SO0KQdBX.js","assets/worker-DSwiBizv.js"]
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
