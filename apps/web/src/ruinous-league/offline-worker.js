const prefix = 'vagabond-ruinous-league-'
const cacheName = prefix + offlineRevision
const scope = new URL(self.registration.scope)
const app = new URL('index.html', scope).href
const assets = new Set(offlineFiles.map((name) => new URL(`../${name}`, scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...assets])))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  const navigation = event.request.mode === 'navigate' && url.origin === scope.origin
    && (url.pathname === scope.pathname || url.pathname === new URL(app).pathname)
  if (!navigation && !assets.has(url.href)) return
  event.respondWith(caches.open(cacheName).then(async (cache) =>
    // These are public build assets. Module and font requests can send a different Origin header from precaching.
    await cache.match(navigation ? app : url.href, { ignoreVary: true }) ?? fetch(event.request)))
})
