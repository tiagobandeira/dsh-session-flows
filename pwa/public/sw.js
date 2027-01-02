const CACHE = 'session-flows-shell-v8'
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
        // Re-fetch the page as a fresh same-origin request instead of reusing
        // the navigation Request. Android can mark that navigation (and the
        // browser's re-issue of it from here) as Sec-Fetch-Site: cross-site,
        // which DSH rejects with 403 before the PWA shell can load. A fresh
        // request is same-origin and does not carry that marker.
        const response = await fetch(request.url, {
          method: 'GET',
          headers: { Accept: 'text/html,application/xhtml+xml' },
          credentials: 'same-origin',
          cache: 'no-cache',
          redirect: 'follow',
        })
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

self.addEventListener('push', (event) => {
  let payload = null
  try {
    payload = event.data?.json?.() ?? null
  } catch {
    payload = null
  }
  if (payload === null || typeof payload !== 'object') {
    payload = {}
    const fallback = event.data?.text?.() ?? ''
    if (fallback !== '') payload.body = fallback
  }
  const title = typeof payload.title === 'string' && payload.title !== ''
    ? payload.title
    : 'Session flows'
  const body = typeof payload.body === 'string' ? payload.body : ''
  const tag = typeof payload.tag === 'string' && payload.tag !== '' ? payload.tag : undefined
  const data = payload.data !== null && typeof payload.data === 'object'
    ? payload.data
    : { kind: 'unknown', target: 'notifications' }
  const timestamp = typeof payload.timestamp === 'number' && Number.isFinite(payload.timestamp)
    ? payload.timestamp
    : Date.now()
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: '/session-flows-app/icons/icon-192.png',
    badge: '/session-flows-app/icons/icon-192.png',
    lang: 'pt-BR',
    tag,
    renotify: tag !== undefined,
    timestamp,
    data,
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data !== null && typeof event.notification.data === 'object'
    ? event.notification.data
    : {}
  const target = typeof data.target === 'string' ? data.target : 'notifications'
  event.waitUntil((async () => {
    if (target === 'dsh') {
      await self.clients.openWindow(new URL('/', self.location.origin).href)
      return
    }
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const client = windows.find(windowClient => windowClient.url.startsWith(self.registration.scope))
    const message = {
      type: 'session-flows:push-open',
      target,
      flowId: typeof data.flowId === 'string' ? data.flowId : null,
      sessionId: typeof data.sessionId === 'string' ? data.sessionId : null,
      agentName: typeof data.agentName === 'string' ? data.agentName : null,
      actionId: typeof data.actionId === 'string' ? data.actionId : null,
    }
    if (client !== undefined) {
      try {
        await client.focus()
      } catch {
        // Focusing can be refused; the message still updates the open app.
      }
      client.postMessage(message)
      return
    }
    const url = new URL('/session-flows-app/', self.location.origin)
    url.searchParams.set('open', target)
    if (message.flowId !== null) url.searchParams.set('flow', message.flowId)
    if (message.sessionId !== null) url.searchParams.set('session', message.sessionId)
    if (message.agentName !== null) url.searchParams.set('agent', message.agentName)
    await self.clients.openWindow(url.href)
  })())
})
