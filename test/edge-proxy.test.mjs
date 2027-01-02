import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, request as httpRequest } from 'node:http'

import { startDshEdgeProxy } from '../edge-proxy.js'

function request(port, { method = 'GET', path = '/', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest({
      host: '127.0.0.1',
      port,
      method,
      path,
      headers,
      agent: false,
    }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', chunk => { body += chunk })
      res.on('end', () => resolve({ status: res.statusCode, body }))
    })
    req.on('error', reject)
    req.end()
  })
}

async function close(server) {
  if (server === undefined || !server.listening) return
  server.closeAllConnections?.()
  await new Promise(resolve => server.close(resolve))
}

test('edge proxy normalizes PWA document and service-worker navigations only', async (t) => {
  const seen = []
  const upstream = createServer((req, res) => {
    seen.push({ method: req.method, url: req.url, site: req.headers['sec-fetch-site'] })
    if (req.headers['sec-fetch-site'] === 'cross-site') {
      res.writeHead(403, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' })
      res.end('forbidden')
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('ok')
  })
  upstream.listen(0, '127.0.0.1')
  await once(upstream, 'listening')
  const upstreamPort = upstream.address().port

  const proxy = startDshEdgeProxy({
    targetOrigin: `http://127.0.0.1:${upstreamPort}`,
    port: 0,
    logger: { error() {} },
  })
  proxy.on('error', () => {})
  await once(proxy, 'listening')
  const proxyPort = proxy.address().port
  t.after(async () => {
    await close(proxy)
    await close(upstream)
  })

  const navigate = { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'navigate' }

  const direct = await request(proxyPort, {
    path: '/session-flows-app/?open=notifications&flow=teste',
    headers: { ...navigate, 'Sec-Fetch-Dest': 'document' },
  })
  assert.deepEqual(direct, { status: 200, body: 'ok' })
  assert.equal(seen.at(-1).url, '/session-flows-app/?open=notifications&flow=teste')
  assert.equal(seen.at(-1).site, 'none')

  // A navigation handled by a service worker is re-issued with dest=empty.
  // This is the refresh path that used to reach DSH as cross-site and fail 403.
  const serviceWorker = await request(proxyPort, {
    path: '/session-flows-app/',
    headers: { ...navigate, 'Sec-Fetch-Dest': 'empty' },
  })
  assert.deepEqual(serviceWorker, { status: 200, body: 'ok' })
  assert.equal(seen.at(-1).site, 'none')

  const cors = await request(proxyPort, {
    path: '/session-flows-app/',
    headers: { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'cors', 'Sec-Fetch-Dest': 'empty' },
  })
  assert.equal(cors.status, 403)
  assert.equal(seen.at(-1).site, 'cross-site')

  const iframe = await request(proxyPort, {
    path: '/session-flows-app/',
    headers: { ...navigate, 'Sec-Fetch-Dest': 'iframe' },
  })
  assert.equal(iframe.status, 403)
  assert.equal(seen.at(-1).site, 'cross-site')

  const post = await request(proxyPort, {
    method: 'POST',
    path: '/api/session-flows',
    headers: { ...navigate, 'Sec-Fetch-Dest': 'document' },
  })
  assert.equal(post.status, 403)
  assert.equal(seen.at(-1).site, 'cross-site')

  const sameOrigin = await request(proxyPort, {
    path: '/session-flows-app/',
    headers: { 'Sec-Fetch-Site': 'same-origin', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' },
  })
  assert.deepEqual(sameOrigin, { status: 200, body: 'ok' })
  assert.equal(seen.at(-1).site, 'same-origin')
})
