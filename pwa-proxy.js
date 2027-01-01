/**
 * Reverse proxy for the dedicated PWA origin.
 *
 * The DSH Web root serves its own manifest with scope `/`. Installing the PWA
 * at the same origin therefore yields the DSH Web app, which opens `/` and hits
 * the DSH Web auth instead of the Session flows route. This proxy is exposed on
 * a separate Tailscale HTTPS port and serves only the Session flows shell, its
 * API/SSE and the official DSH pairing endpoints. The DSH Web root manifest is
 * never exposed on this origin.
 */
import { createServer, request as httpRequest } from 'node:http'

const PWA_PREFIX = '/session-flows-app'
const API_PREFIX = '/api/session-flows'
const PAIRING_PREFIX = '/pairing'
const MANIFEST_PATH = '/manifest.webmanifest'
const PWA_MANIFEST_PATH = `${PWA_PREFIX}/manifest.webmanifest`
const PORT = Number(process.env.DSH_SESSION_FLOWS_PWA_PORT ?? 3090)

function isAllowed(pathname) {
  return pathname === PWA_PREFIX
    || pathname.startsWith(`${PWA_PREFIX}/`)
    || pathname === API_PREFIX
    || pathname.startsWith(`${API_PREFIX}/`)
    || pathname === PAIRING_PREFIX
    || pathname.startsWith(`${PAIRING_PREFIX}/`)
    || pathname === MANIFEST_PATH
}

function sendText(res, status, text) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(text)
}

function handleRequest(req, res, target, logger) {
  let url
  try {
    url = new URL(req.url ?? '/', 'http://localhost')
  } catch {
    sendText(res, 400, 'Bad request')
    return
  }

  if (url.pathname === '/') {
    res.writeHead(302, {
      Location: `${PWA_PREFIX}/`,
      'Cache-Control': 'no-store',
    })
    res.end()
    return
  }

  const targetPath = url.pathname === MANIFEST_PATH ? PWA_MANIFEST_PATH : url.pathname
  if (!isAllowed(targetPath)) {
    sendText(res, 404, 'Not found')
    return
  }

  const headers = { ...req.headers }
  const upstream = httpRequest({
    hostname: target.hostname,
    port: target.port || 80,
    method: req.method,
    path: `${targetPath}${url.search}`,
    headers,
  }, (upstreamResponse) => {
    res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers)
    upstreamResponse.on('error', () => res.destroy())
    upstreamResponse.pipe(res)
  })
  upstream.on('error', (error) => {
    logger?.error?.(`session-flows: PWA proxy upstream failed: ${error instanceof Error ? error.message : String(error)}`)
    if (!res.headersSent) sendText(res, 502, 'Bad gateway')
    else res.destroy()
  })
  res.on('close', () => upstream.destroy())
  req.on('aborted', () => upstream.destroy())
  req.pipe(upstream)
}

/**
 * Bind the dedicated-origin proxy to loopback. Tailscale Serve publishes it.
 * The server is unauthenticated only because it exposes the public PWA shell
 * and the DSH API/pairing endpoints, which keep their own authentication.
 */
export function startPwaProxy({ targetOrigin, logger }) {
  const target = new URL(targetOrigin)
  const server = createServer((req, res) => handleRequest(req, res, target, logger))
  server.requestTimeout = 0
  server.headersTimeout = 60_000
  server.on('error', (error) => {
    logger?.error?.(`session-flows: PWA proxy could not listen on 127.0.0.1:${PORT}: ${error instanceof Error ? error.message : String(error)}`)
  })
  server.listen(PORT, '127.0.0.1')
  return server
}
