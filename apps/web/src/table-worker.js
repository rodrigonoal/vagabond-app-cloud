// The build supplies a versioned allowlist. Never cache requests from the cloud client.
const scope = new URL(self.registration.scope).pathname
const prefix = scope === '/mesa-local/' ? 'vagabond-local-table-' : 'vagabond-ruinous-league-'
const version = prefix + offlineRevision
const files = new Set(offlineFiles.map((file) => '/' + file))
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      const paths = [...files]
      for (let i = 0; i < paths.length; i += 32) {
        await cache.addAll(
          paths.slice(i, i + 32).map((path) => new Request(path, { cache: 'reload', credentials: 'omit' })),
        )
      }
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(prefix) && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = event.request.mode === 'navigate' && url.pathname.startsWith(scope) ? scope + 'index.html' : url.pathname
  if (files.has(path))
    event.respondWith(caches.open(version).then(async (cache) => (await cache.match(path, { ignoreVary: true })) || fetch(event.request)))
})
