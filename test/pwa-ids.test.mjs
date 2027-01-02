import assert from 'node:assert/strict'
import test from 'node:test'

import { newId } from '../pwa/src/ids.ts'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u

test('newId generates a valid v4 UUID', () => {
  assert.match(newId(), UUID_V4)
})

test('newId falls back to getRandomValues when randomUUID is unavailable', () => {
  const original = globalThis.crypto
  try {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: {
        getRandomValues(array) {
          for (let index = 0; index < array.length; index += 1) array[index] = index * 7 + 1
          return array
        },
      },
    })
    const id = newId()
    assert.match(id, UUID_V4)
  } finally {
    Object.defineProperty(globalThis, 'crypto', { configurable: true, value: original })
  }
})
