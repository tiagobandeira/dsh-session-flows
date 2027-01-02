import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../pwa/public/sw.js', import.meta.url), 'utf8')

function loadServiceWorker(fetchImpl) {
  const listeners = new Map()
  const cache = {
    put: async () => {},
    add: async () => {},
  }
  const caches = {
    open: async () => cache,
    match: async () => undefined,
    keys: async () => [],
  }
  const self = {
    location: { origin: 'https://example.test' },
    registration: {
      scope: 'https://example.test/session-flows-app/',
      showNotification: async () => {},
    },
    clients: {
      claim: async () => {},
      matchAll: async () => [],
      openWindow: async () => {},
    },
    skipWaiting: async () => {},
    addEventListener(type, listener) {
      listeners.set(type, listener)
    },
  }
  const load = new Function('self', 'caches', 'fetch', 'Response', 'URL', source)
  load(self, caches, fetchImpl, Response, URL)
  return { listeners, cache }
}

test('service worker refresh fetches the PWA shell as a fresh same-origin request', async () => {
  const calls = []
  const cacheWrites = []
  const fetchImpl = async (input, init) => {
    calls.push({ input, init })
    return new Response('<html>ok</html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }
  const { listeners, cache } = loadServiceWorker(fetchImpl)
  cache.put = async (...args) => { cacheWrites.push(args) }

  const request = {
    method: 'GET',
    mode: 'navigate',
    url: 'https://example.test/session-flows-app/?open=notifications&flow=teste',
  }
  let responsePromise
  listeners.get('fetch')({
    request,
    respondWith(value) { responsePromise = value },
  })
  const response = await responsePromise

  assert.equal(response.status, 200)
  assert.equal(calls.length, 1)
  assert.equal(typeof calls[0].input, 'string')
  assert.equal(calls[0].input, request.url)
  assert.notEqual(calls[0].input, request)
  assert.equal(calls[0].init.method, 'GET')
  assert.equal(calls[0].init.credentials, 'same-origin')
  assert.equal(calls[0].init.cache, 'no-cache')
  assert.equal(calls[0].init.redirect, 'follow')
  assert.match(calls[0].init.headers.Accept, /text\/html/u)
  assert.equal(cacheWrites.length, 1)
  assert.equal(cacheWrites[0][0], '/session-flows-app/')
})

test('service worker keeps API and pairing requests out of its fetch handling', () => {
  const calls = []
  const { listeners } = loadServiceWorker(async (...args) => {
    calls.push(args)
    return new Response('ok')
  })
  for (const path of ['/api/session-flows/push/status?clientId=test', '/pairing/status']) {
    let responded = false
    listeners.get('fetch')({
      request: {
        method: 'GET',
        mode: 'cors',
        destination: 'empty',
        url: `https://example.test${path}`,
      },
      respondWith() { responded = true },
    })
    assert.equal(responded, false)
  }
  assert.equal(calls.length, 0)
})
