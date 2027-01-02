/** Durable Web Push subscriptions and per-device preferences for the PWA. */

import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'push.json'
const STATE_VERSION = 1
const MAX_DEVICES = 32
const MAX_MUTED_FLOW_IDS = 200
const MAX_PRESENCE_ENTRIES = 64
const MAX_CLIENT_ID_LENGTH = 128
const PRESENCE_TTL_MS = 20_000

export const PUSH_CATEGORIES = ['dshPermission', 'pluginAuthorization', 'reply']
export const PUSH_VAPID_SUBJECT = 'https://github.com/tiagobandeira/dsh-session-flows'
export const PUSH_PRESENCE_TTL_MS = PRESENCE_TTL_MS

// Browser push endpoints are the only network targets this feature should
// ever contact. Keeping an allowlist prevents an authenticated device from
// turning the host into an arbitrary HTTPS POST client.
const PUSH_ENDPOINT_SUFFIXES = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com',
]

const CLIENT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/
const RESERVED_IDS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * @param {string} flowsDirectory
 * @param {{ logger?: { warn?: Function, error?: Function }, webPush?: any }} [options]
 */
export function createPushStore({ flowsDirectory, logger, webPush }) {
  if (typeof flowsDirectory !== 'string' || flowsDirectory.trim() === '') {
    throw new Error('push store requires a flows directory')
  }
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  const push = webPush

  let state = emptyState()
  let writes = Promise.resolve()
  const presence = new Map()

  const ready = (async () => {
    try {
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      state = normalizeState(parsed)
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        log(error, 'load push subscriptions')
      }
      state = emptyState()
    }
  })()

  function log(error, action) {
    logger?.warn?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  function emptyState() {
    return { version: STATE_VERSION, vapid: null, devices: Object.create(null) }
  }

  function normalizeState(value) {
    if (!isRecord(value) || value.version !== STATE_VERSION) return emptyState()
    const vapid = normalizeVapid(value.vapid)
    if (vapid === null) return emptyState()
    const devices = Object.create(null)
    if (isRecord(value.devices)) {
      for (const [clientId, rawDevice] of Object.entries(value.devices)) {
        const device = normalizeStoredDevice(clientId, rawDevice)
        if (device !== null && Object.keys(devices).length < MAX_DEVICES) {
          devices[clientId] = device
        }
      }
    }
    return { version: STATE_VERSION, vapid, devices }
  }

  function normalizeVapid(value) {
    if (!isRecord(value)) return null
    const publicKey = nonEmptyString(value.publicKey)
    const privateKey = nonEmptyString(value.privateKey)
    if (publicKey === null || privateKey === null) return null
    return {
      publicKey,
      privateKey,
      subject: nonEmptyString(value.subject) ?? PUSH_VAPID_SUBJECT,
      createdAt: finiteNumber(value.createdAt) ?? 0,
    }
  }

  function normalizeStoredDevice(clientId, value) {
    if (!validClientId(clientId) || !isRecord(value)) return null
    const subscription = normalizeSubscription(value.subscription)
    const preferences = normalizeStoredPreferences(value.preferences)
    if (subscription === null) preferences.enabled = false
    return {
      clientId,
      subscription,
      preferences,
      createdAt: finiteNumber(value.createdAt) ?? 0,
      updatedAt: finiteNumber(value.updatedAt) ?? 0,
    }
  }

  function normalizeStoredPreferences(value) {
    const source = isRecord(value) ? value : {}
    const categories = isRecord(source.categories) ? source.categories : {}
    return {
      enabled: source.enabled === true,
      categories: {
        dshPermission: categories.dshPermission !== false,
        pluginAuthorization: categories.pluginAuthorization !== false,
        reply: categories.reply !== false,
      },
      mutedFlowIds: normalizeMutedFlowIds(source.mutedFlowIds),
    }
  }

  function normalizeSubscription(value) {
    if (!isRecord(value)) return null
    const endpoint = nonEmptyString(value.endpoint)
    if (endpoint === null || !supportedPushEndpoint(endpoint)) return null
    const keys = isRecord(value.keys) ? value.keys : null
    if (keys === null) return null
    const p256dh = nonEmptyString(keys.p256dh)
    const auth = nonEmptyString(keys.auth)
    if (p256dh === null || auth === null) return null
    if (p256dh.length > 1024 || auth.length > 512) return null
    const expirationTime = value.expirationTime === null || value.expirationTime === undefined
      ? null
      : finiteNumber(value.expirationTime)
    return {
      endpoint,
      expirationTime,
      keys: { p256dh, auth },
    }
  }

  function supportedPushEndpoint(endpoint) {
    let url
    try {
      url = new URL(endpoint)
    } catch {
      return false
    }
    if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') return false
    const host = url.hostname.toLowerCase()
    return PUSH_ENDPOINT_SUFFIXES.some(suffix => host === suffix || host.endsWith(`.${suffix}`))
  }

  function validClientId(value) {
    return typeof value === 'string'
      && value.trim() === value
      && value.length > 0
      && value.length <= MAX_CLIENT_ID_LENGTH
      && CLIENT_ID_PATTERN.test(value)
      && !RESERVED_IDS.has(value)
  }

  function requireClientId(value) {
    if (!validClientId(value)) throw pushError('push-client-invalid')
    return value
  }

  function clonePreferences(preferences) {
    return {
      enabled: preferences.enabled === true,
      categories: {
        dshPermission: preferences.categories.dshPermission !== false,
        pluginAuthorization: preferences.categories.pluginAuthorization !== false,
        reply: preferences.categories.reply !== false,
      },
      mutedFlowIds: [...preferences.mutedFlowIds],
    }
  }

  function publicDevice(device) {
    const preferences = device?.preferences ?? defaultPreferences()
    return {
      clientId: device?.clientId ?? null,
      enabled: device?.preferences?.enabled === true && device?.subscription !== null,
      categories: { ...preferences.categories },
      mutedFlowIds: [...preferences.mutedFlowIds],
      hasSubscription: device?.subscription !== null && device?.subscription !== undefined,
    }
  }

  function defaultPreferences() {
    return {
      enabled: false,
      categories: {
        dshPermission: true,
        pluginAuthorization: true,
        reply: true,
      },
      mutedFlowIds: [],
    }
  }

  function cloneDevice(device) {
    if (device === undefined) return undefined
    return {
      clientId: device.clientId,
      subscription: device.subscription === null
        ? null
        : {
          endpoint: device.subscription.endpoint,
          expirationTime: device.subscription.expirationTime,
          keys: { ...device.subscription.keys },
        },
      preferences: clonePreferences(device.preferences),
      createdAt: device.createdAt,
      updatedAt: device.updatedAt,
    }
  }

  async function ensureVapid() {
    await ready
    await writes
    if (state.vapid !== null) return { ...state.vapid }
    return serialize(async () => {
      if (state.vapid === null) {
        const keys = push.generateVAPIDKeys()
        state.vapid = {
          publicKey: String(keys.publicKey ?? ''),
          privateKey: String(keys.privateKey ?? ''),
          subject: PUSH_VAPID_SUBJECT,
          createdAt: Date.now(),
        }
        await persist()
      }
      return { ...state.vapid }
    })
  }

  function serialize(operation) {
    const run = writes.then(async () => {
      await ready
      return operation()
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = path.join(directory, `.${STATE_FILE}.${process.pid}.${Date.now()}.tmp`)
    await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
    await rename(temporary, file)
    try {
      await chmod(file, 0o600)
    } catch {
      // Windows does not apply POSIX modes; the user profile already protects the file.
    }
  }

  function touch(device) {
    const now = Date.now()
    if (device.createdAt === 0) device.createdAt = now
    device.updatedAt = now
    return device
  }

  async function status(clientId) {
    const id = requireClientId(clientId)
    await ready
    await writes
    const vapid = await ensureVapid()
    const device = state.devices[id]
    return {
      publicKey: vapid.publicKey,
      device: publicDevice(device),
      // `clientId` is echoed only when the device already exists; the caller
      // already knows its local id, so unknown ids stay stateless here.
      known: device !== undefined,
    }
  }

  async function subscribe(clientId, subscription) {
    const id = requireClientId(clientId)
    const normalized = normalizeSubscription(subscription)
    if (normalized === null) throw pushError('push-subscription-invalid')
    return serialize(async () => {
      const now = Date.now()
      let device = state.devices[id]
      if (device === undefined) {
        const ids = Object.keys(state.devices)
        if (ids.length >= MAX_DEVICES) {
          ids.sort((left, right) => state.devices[left].updatedAt - state.devices[right].updatedAt)
          for (const old of ids.slice(0, ids.length - MAX_DEVICES + 1)) delete state.devices[old]
        }
        device = {
          clientId: id,
          subscription: null,
          preferences: defaultPreferences(),
          createdAt: now,
          updatedAt: now,
        }
        state.devices[id] = device
      }
      device.subscription = normalized
      device.preferences.enabled = true
      touch(device)
      await persist()
      return publicDevice(device)
    })
  }

  async function updatePreferences(clientId, patch) {
    const id = requireClientId(clientId)
    const normalized = normalizePreferencesPatch(patch)
    return serialize(async () => {
      let device = state.devices[id]
      const now = Date.now()
      if (device === undefined) {
        device = {
          clientId: id,
          subscription: null,
          preferences: defaultPreferences(),
          createdAt: now,
          updatedAt: now,
        }
        state.devices[id] = device
      }
      if (normalized.enabled !== undefined) {
        device.preferences.enabled = normalized.enabled && device.subscription !== null
      }
      if (normalized.categories !== undefined) {
        device.preferences.categories = {
          ...device.preferences.categories,
          ...normalized.categories,
        }
      }
      if (normalized.mutedFlowIds !== undefined) {
        device.preferences.mutedFlowIds = normalized.mutedFlowIds
      }
      touch(device)
      await persist()
      return publicDevice(device)
    })
  }

  async function removeSubscription(clientId) {
    if (!validClientId(clientId)) return false
    return serialize(async () => {
      const device = state.devices[clientId]
      if (device === undefined || device.subscription === null) return false
      device.subscription = null
      device.preferences.enabled = false
      touch(device)
      await persist()
      return true
    })
  }

  async function listDevices() {
    await ready
    await writes
    const devices = []
    for (const device of Object.values(state.devices)) {
      const copy = cloneDevice(device)
      if (copy !== undefined) devices.push(copy)
    }
    return devices
  }

  async function getDevice(clientId) {
    if (!validClientId(clientId)) return undefined
    await ready
    await writes
    return cloneDevice(state.devices[clientId])
  }

  async function vapidDetails() {
    const vapid = await ensureVapid()
    return {
      subject: vapid.subject,
      publicKey: vapid.publicKey,
      privateKey: vapid.privateKey,
    }
  }

  function updatePresence(clientId, input) {
    if (!validClientId(clientId) || !isRecord(input)) return null
    const entry = {
      visible: input.visible === true,
      view: nonEmptyString(input.view)?.slice(0, 40) ?? null,
      flowId: nonEmptyString(input.flowId)?.slice(0, 200) ?? null,
      sessionId: nonEmptyString(input.sessionId)?.slice(0, 200) ?? null,
      updatedAt: Date.now(),
    }
    presence.delete(clientId)
    presence.set(clientId, entry)
    while (presence.size > MAX_PRESENCE_ENTRIES) {
      const oldest = presence.keys().next().value
      if (oldest === undefined) break
      presence.delete(oldest)
    }
    return entry
  }

  function presenceOf(clientId) {
    if (!validClientId(clientId)) return null
    const entry = presence.get(clientId)
    if (entry === undefined) return null
    if (Date.now() - entry.updatedAt > PRESENCE_TTL_MS) {
      presence.delete(clientId)
      return null
    }
    return { ...entry }
  }

  function clearPresence(clientId) {
    if (typeof clientId === 'string') presence.delete(clientId)
  }

  function dispose() {
    presence.clear()
  }

  return {
    ready,
    status,
    subscribe,
    updatePreferences,
    removeSubscription,
    listDevices,
    getDevice,
    vapidDetails,
    updatePresence,
    presenceOf,
    clearPresence,
    dispose,
  }
}

function normalizePreferencesPatch(input) {
  if (!isRecord(input)) throw pushError('push-preferences-invalid')
  const result = {}
  if (input.enabled !== undefined) {
    if (typeof input.enabled !== 'boolean') throw pushError('push-preferences-invalid')
    result.enabled = input.enabled
  }
  if (input.categories !== undefined) {
    if (!isRecord(input.categories)) throw pushError('push-preferences-invalid')
    const categories = {}
    for (const kind of PUSH_CATEGORIES) {
      if (input.categories[kind] === undefined) continue
      if (typeof input.categories[kind] !== 'boolean') throw pushError('push-preferences-invalid')
      categories[kind] = input.categories[kind]
    }
    result.categories = categories
  }
  if (input.mutedFlowIds !== undefined) {
    if (!Array.isArray(input.mutedFlowIds)) throw pushError('push-preferences-invalid')
    for (const entry of input.mutedFlowIds) {
      if (typeof entry !== 'string') throw pushError('push-preferences-invalid')
    }
    result.mutedFlowIds = normalizeMutedFlowIds(input.mutedFlowIds)
  }
  return result
}

function normalizeMutedFlowIds(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const result = []
  for (const entry of value) {
    if (typeof entry !== 'string') continue
    const id = entry.trim()
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    result.push(id)
    if (result.length >= MAX_MUTED_FLOW_IDS) break
  }
  return result
}

function pushError(code) {
  const error = new Error(code)
  error.code = code
  return error
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
