// The service worker. The build fills in FILES and VERSION and writes it to dist/sw.js.
// It keeps the whole site on the device, so lessons open without a connection.
const VERSION = '__VERSION__'
const FILES = ['__FILES__']
const PREFIX = 'ai-learning-companion-' // Other sites can share this address, so touch only our own caches.
const CACHE = PREFIX + VERSION
const SCOPE = self.registration.scope
const address = (file) => new URL(file, SCOPE).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await Promise.all(
        FILES.map(async (file) => {
          const url = address(file)
          // Names in assets/ change with their content, so an old copy is still right.
          const fixed = file.startsWith('assets/')
          const old = fixed && (await caches.match(url, { ignoreVary: true }))
          const response = old || (await fetch(url, { cache: fixed ? 'default' : 'reload' }))
          if (!response.ok) throw new Error(`${file}: ${response.status}`)
          await cache.put(url, response)
        }),
      )
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

// A new version waits until the learner presses Update, or closes the app.
self.addEventListener('message', (event) => {
  if (event.data === 'update') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return
  const url = request.url.split(/[?#]/)[0]
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      return (await cache.match(url === SCOPE ? address('index.html') : url, { ignoreVary: true })) ?? fetch(request)
    })(),
  )
})
