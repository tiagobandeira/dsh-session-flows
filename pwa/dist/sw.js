const CACHE = 'session-flows-shell-v5'
const SCOPE = '/session-flows-app/'
const SHELL = [
  `${SCOPE}`,
  `${SCOPE}manifest.webmanifest`,
  `${SCOPE}icons/icon-192.png`,
  `${SCOPE}icons/icon-512.png`,
  `${SCOPE}icons/apple-touch-icon.png`,
  `${SCOPE}fonts/inter-latin.woff2`,
]

async function cacheShell() {
  const cache = await caches.open(CACHE)
  await Promise.allSettled(SHELL.map(url => cache.add(url)))
  try {
    const response = await fetch(`${SCOPE}`, { credentials: 'same-origin' })
    if (!response.ok) return
    const html = await response.clone().text()
    await cache.put(`${SCOPE}`, response)
    const assets = [...html.matchAll(/(?:src|href)="(\/session-flows-app\/[^"]+)"/g)]
      .map(match => match[1])
      .filter(url => url !== SCOPE && !url.endsWith('manifest.webmanifest'))
    await Promise.allSettled([...new Set(assets)].map(url => cache.add(url)))
  } catch {
    // Offline caching is best effort; the navigation still falls back to the shell.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await cacheShell()
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys
      .filter(key => key.startsWith('session-flows-shell-') && key !== CACHE)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Authentication, pairing, API and SSE stay strictly network-only.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/pairing')) return
  if (!url.pathname.startsWith(SCOPE) && !(request.mode === 'navigate' && url.pathname === '/session-flows-app')) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(CACHE)
          await cache.put(`${SCOPE}`, response.clone())
        }
        return response
      } catch {
        const cached = await caches.match(`${SCOPE}`)
        return cached ?? new Response('Session flows está offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      }
    })())
    return
  }

  if (!url.pathname.startsWith(SCOPE)) return
  event.respondWith((async () => {
    const cached = await caches.match(request)
    if (cached !== undefined) return cached
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(CACHE)
      await cache.put(request, response.clone())
    }
    return response
  })())
})
