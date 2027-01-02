/**
 * Edge proxy for the DSH origin.
 *
 * Android's installed PWA navigation can arrive with Sec-Fetch-Site: cross-site
 * even though it is a top-level launch of the same origin. DSH rejects that
 * with 403 before routing or authentication (including the public PWA shell and
 * manifest). A navigation handled by the service worker is re-issued as
 * mode=navigate, dest=empty instead of dest=document. This proxy normalizes
 * both forms for GET/HEAD only and leaves API/pairing requests and the DSH's
 * cross-site protections for other modes and methods untouched. WebSocket
 * upgrades are forwarded unchanged.
 */
import { createServer, request as httpRequest } from 'node:http'

const PORT = Number(process.env.DSH_SESSION_FLOWS_EDGE_PORT ?? 3098)

function optionsFor(target, req) {
  const headers = { ...req.headers }
  if (
    (req.method === 'GET' || req.method === 'HEAD')
    && headers['sec-fetch-site'] === 'cross-site'
    && headers['sec-fetch-mode'] === 'navigate'
    && (headers['sec-fetch-dest'] === 'document' || headers['sec-fetch-dest'] === 'empty')
  ) {
    headers['sec-fetch-site'] = 'none'
  }
  return {
    hostname: target.hostname,
    port: target.port || 80,
    method: req.method,
    path: req.url,
    headers,
  }
}

function writeRawResponse(socket, response) {
  let raw = `HTTP/1.1 ${response.statusCode} ${response.statusMessage ?? ''}\r\n`
  for (let index = 0; index < response.rawHeaders.length; index += 2) {
    raw += `${response.rawHeaders[index]}: ${response.rawHeaders[index + 1]}\r\n`
  }
  raw += '\r\n'
  socket.write(raw)
}

function logError(logger, message, error) {
  logger?.error?.(`session-flows: edge proxy ${message}: ${error instanceof Error ? error.message : String(error)}`)
}

export function startDshEdgeProxy({ targetOrigin, logger, port = PORT }) {
  const target = new URL(targetOrigin)
  const server = createServer((req, res) => {
    const upstream = httpRequest(optionsFor(target, req), (upstreamResponse) => {
      res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers)
      upstreamResponse.on('error', () => res.destroy())
      upstreamResponse.pipe(res)
    })
    upstream.on('error', (error) => {
      logError(logger, 'upstream failed', error)
      if (!res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end('Bad gateway')
      } else {
        res.destroy()
      }
    })
    res.on('close', () => upstream.destroy())
    req.on('aborted', () => upstream.destroy())
    req.pipe(upstream)
  })

  server.on('upgrade', (req, socket, head) => {
    const upstream = httpRequest(optionsFor(target, req))
    upstream.on('upgrade', (upstreamResponse, upstreamSocket, upstreamHead) => {
      writeRawResponse(socket, upstreamResponse)
      if (upstreamHead.length > 0) socket.write(upstreamHead)
      if (head.length > 0) upstreamSocket.write(head)
      upstreamSocket.pipe(socket)
      socket.pipe(upstreamSocket)
      upstreamSocket.on('error', () => socket.destroy())
      socket.on('error', () => upstreamSocket.destroy())
    })
    upstream.on('response', (upstreamResponse) => {
      writeRawResponse(socket, upstreamResponse)
      upstreamResponse.pipe(socket)
    })
    upstream.on('error', (error) => {
      logError(logger, 'upgrade failed', error)
      socket.destroy()
    })
    socket.on('error', () => upstream.destroy())
    upstream.end()
  })

  server.requestTimeout = 0
  server.headersTimeout = 60_000
  server.on('error', (error) => {
    logError(logger, `could not listen on 127.0.0.1:${port}`, error)
  })
  server.listen(port, '127.0.0.1')
  return server
}
