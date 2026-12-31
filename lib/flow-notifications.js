/** Durable, flow-scoped unread message metadata for the panel's inbox badges. */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'notifications.json'
const MAX_NOTIFICATIONS = 1_000

/**
 * @param {{ ctx: import('@deepseek-ai/cordis').Context, flowsDirectory: string, onChange?: () => void }} options
 * @returns {{
 *   add(notification: { id: string, sessionId: string, kind: 'request' | 'reply', flowName: string, from: string, to: string, createdAt?: number }): Promise<any>,
 *   remove(id: string): Promise<number>,
 *   markSessionRead(sessionId: string): Promise<number>,
 *   list(): Promise<Array<any>>,
 * }}
 */
export function createFlowNotificationStore({ ctx, flowsDirectory, onChange }) {
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  /** @type {Array<any>} */
  let notifications = []
  let writes = Promise.resolve()

  function log(error, action) {
    ctx.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  function normalize(input) {
    if (
      input === null
      || typeof input !== 'object'
      || typeof input.id !== 'string'
      || input.id.trim() === ''
      || typeof input.sessionId !== 'string'
      || input.sessionId.trim() === ''
      || typeof input.flowName !== 'string'
      || typeof input.from !== 'string'
      || typeof input.to !== 'string'
    ) return null
    return {
      id: input.id.trim(),
      sessionId: input.sessionId.trim(),
      kind: input.kind === 'reply' ? 'reply' : 'request',
      flowName: input.flowName,
      from: input.from,
      to: input.to,
      createdAt: Number.isFinite(input.createdAt) ? input.createdAt : Date.now(),
    }
  }

  function cap() {
    if (notifications.length > MAX_NOTIFICATIONS) {
      notifications = notifications.slice(notifications.length - MAX_NOTIFICATIONS)
    }
  }

  async function load() {
    try {
      await mkdir(directory, { recursive: true })
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      const items = Array.isArray(parsed?.unread) ? parsed.unread : []
      const seen = new Set()
      notifications = []
      for (const item of items) {
        const normalized = normalize(item)
        if (normalized === null || seen.has(normalized.id)) continue
        seen.add(normalized.id)
        notifications.push(normalized)
      }
      cap()
    } catch (error) {
      if (error?.code !== 'ENOENT') log(error, 'load the notification inbox')
      notifications = []
    }
  }

  const ready = load()

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
    await writeFile(temporary, JSON.stringify({ version: 1, unread: notifications }, null, 2), 'utf8')
    await rename(temporary, file)
  }

  function enqueue(mutator) {
    const run = writes.then(async () => {
      await ready
      const result = mutator()
      await persist()
      try {
        onChange?.()
      } catch (error) {
        log(error, 'broadcast a notification inbox change')
      }
      return result
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  function add(input) {
    return enqueue(() => {
      const notification = normalize(input)
      if (notification === null) return null
      if (notifications.some(existing => existing.id === notification.id)) return notification
      notifications.push(notification)
      cap()
      return notification
    })
  }

  function remove(id) {
    return enqueue(() => {
      if (typeof id !== 'string' || id === '') return 0
      const before = notifications.length
      notifications = notifications.filter(notification => notification.id !== id)
      return before - notifications.length
    })
  }

  function markSessionRead(sessionId) {
    return enqueue(() => {
      if (typeof sessionId !== 'string' || sessionId === '') return 0
      const before = notifications.length
      notifications = notifications.filter(notification => notification.sessionId !== sessionId)
      return before - notifications.length
    })
  }

  async function list() {
    await writes
    await ready
    return notifications.map(notification => ({ ...notification }))
  }

  return { add, remove, markSessionRead, list }
}
