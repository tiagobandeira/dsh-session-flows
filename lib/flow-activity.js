/** Compact, durable activity timeline for the flow's human-facing group room. */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'activity.json'
const MAX_EVENTS = 600
const MAX_TEXT = 600

/**
 * @param {{
 *   ctx: import('@deepseek-ai/cordis').Context,
 *   flowsDirectory: string,
 *   onChange?: () => void,
 * }} options
 */
export function createFlowActivityStore({ ctx, flowsDirectory, onChange }) {
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  /** @type {Array<any>} */
  let events = []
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
      || typeof input.flowId !== 'string'
      || input.flowId.trim() === ''
      || typeof input.kind !== 'string'
      || input.kind.trim() === ''
      || typeof input.text !== 'string'
      || input.text.trim() === ''
      || typeof input.actor !== 'string'
      || input.actor.trim() === ''
    ) return null
    const text = input.text.trim()
    return {
      id: typeof input.id === 'string' && input.id !== '' ? input.id : `session-flows:activity:${randomUUID()}`,
      flowId: input.flowId.trim(),
      flowName: typeof input.flowName === 'string' ? input.flowName : '',
      kind: input.kind.trim(),
      actor: input.actor.trim(),
      actorAgent: typeof input.actorAgent === 'string' ? input.actorAgent.trim() : '',
      target: typeof input.target === 'string' ? input.target.trim() : '',
      targetAgent: typeof input.targetAgent === 'string' ? input.targetAgent.trim() : '',
      sourceSessionId: typeof input.sourceSessionId === 'string' ? input.sourceSessionId : '',
      targetSessionId: typeof input.targetSessionId === 'string' ? input.targetSessionId : '',
      requestId: typeof input.requestId === 'string' ? input.requestId : '',
      text: text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 1)}…` : text,
      createdAt: Number.isFinite(input.createdAt) ? input.createdAt : Date.now(),
    }
  }

  function cap() {
    if (events.length <= MAX_EVENTS) return
    events = [...events]
      .sort((left, right) => left.createdAt - right.createdAt)
      .slice(events.length - MAX_EVENTS)
  }

  async function load() {
    try {
      await mkdir(directory, { recursive: true })
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      const items = Array.isArray(parsed?.events) ? parsed.events : []
      const seen = new Set()
      events = []
      for (const item of items) {
        const event = normalize(item)
        if (event === null || seen.has(event.id)) continue
        seen.add(event.id)
        events.push(event)
      }
      cap()
    } catch (error) {
      if (error?.code !== 'ENOENT') log(error, 'load the flow activity')
      events = []
    }
  }

  const ready = load()

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
    await writeFile(temporary, JSON.stringify({ version: 1, events }, null, 2), 'utf8')
    await rename(temporary, file)
  }

  function record(input) {
    const event = normalize(input)
    if (event === null) return Promise.resolve(null)
    const run = writes.then(async () => {
      await ready
      if (events.some(item => item.id === event.id)) return { ...event }
      events.push(event)
      cap()
      await persist()
      try {
        onChange?.()
      } catch (error) {
        log(error, 'notify the flow activity change')
      }
      return { ...event }
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  async function list(flowId, limit = 80) {
    await writes
    await ready
    const wantedFlow = typeof flowId === 'string' ? flowId.trim() : ''
    const chosen = wantedFlow === '' ? events : events.filter(event => event.flowId === wantedFlow)
    const count = Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_EVENTS) : 80
    return [...chosen]
      .sort((left, right) => right.createdAt - left.createdAt)
      .slice(0, count)
      .map(event => ({ ...event }))
  }

  function dispose() {
    // Writes settle independently; there are no timers or connections to release.
  }

  return { ready, record, list, dispose }
}
