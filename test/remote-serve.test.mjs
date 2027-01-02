import assert from 'node:assert/strict'
import test from 'node:test'

import { parseRemoteServeResult } from '../lib/remote-serve.js'

test('parses the Tailscale Serve result with a leading UTF-8 BOM', () => {
  const parsed = parseRemoteServeResult(
    '\uFEFF{"ok":true,"dnsName":"box.tail.ts.net","url":"https://box.tail.ts.net/","error":"cleanup warning"}',
  )
  assert.deepEqual(parsed, {
    ok: true,
    dnsName: 'box.tail.ts.net',
    url: 'https://box.tail.ts.net/',
    error: 'cleanup warning',
  })
})

test('parses a plain JSON result', () => {
  assert.deepEqual(
    parseRemoteServeResult('{"ok":true,"dnsName":"box.tail.ts.net"}'),
    { ok: true, dnsName: 'box.tail.ts.net' },
  )
})

test('returns null for missing or invalid helper output', () => {
  assert.equal(parseRemoteServeResult(''), null)
  assert.equal(parseRemoteServeResult('not json'), null)
  assert.equal(parseRemoteServeResult(null), null)
})
