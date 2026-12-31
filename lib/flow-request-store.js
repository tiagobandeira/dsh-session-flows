/** Durable ledger for unanswered flow requests. */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'requests.json'
const MAX_REQUESTS = 2_000

/**
 * @param {{ ctx: import('@deepseek-ai/cordis').Context, flowsDirectory: string }} options
 * @returns {{
 *   add(record: any): Promise<any>,
 *   update(record: any): Promise<any>,
 *   remove(requestId: string): Promise<number>,
 *   list(): Promise<Array<any>>,
 * }}
 */
export function createFlowRequestStore({ ctx, flowsDirectory }) {
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  /** @type {Array<any>} */
  let requests = []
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
      || typeof input.requestId !== 'string'
      || input.requestId.trim() === ''
      || typeof input.sourceSessionId !== 'string'
      || input.sourceSessionId.trim() === ''
      || typeof input.targetSessionId !== 'string'
      || input.targetSessionId.trim() === ''
      || typeof input.flowName !== 'string'
      || typeof input.sourceLabel !== 'string'
      || typeof input.targetLabel !== 'string'
    ) return null
    const requestText = typeof input.requestText === 'string' ? input.requestText : ''
    const answerText = typeof input.answerText === 'string' ? input.answerText : ''
    const replyRequestId = typeof input.replyRequestId === 'string' && input.replyRequestId.trim() !== ''
      ? input.replyRequestId.trim()
      : undefined
    const claimTurn = Number.isSafeInteger(input.claimTurn) ? input.claimTurn : undefined
    const sourceAgentName = typeof input.sourceAgentName === 'string' ? input.sourceAgentName.trim() : ''
    const targetAgentName = typeof input.targetAgentName === 'string' ? input.targetAgentName.trim() : ''
    const flowId = typeof input.flowId === 'string' && input.flowId.trim() !== ''
      ? input.flowId.trim()
      : undefined
    return {
      requestId: input.requestId.trim(),
      sourceSessionId: input.sourceSessionId.trim(),
      targetSessionId: input.targetSessionId.trim(),
      flowName: input.flowName,
      ...(flowId === undefined ? {} : { flowId }),
      sourceLabel: input.sourceLabel,
      targetLabel: input.targetLabel,
      ...(sourceAgentName === '' ? {} : { sourceAgentName }),
      ...(targetAgentName === '' ? {} : { targetAgentName }),
      requestText,
      answerText,
      ...(replyRequestId === undefined ? {} : { replyRequestId }),
      ...(claimTurn === undefined ? {} : { claimTurn }),
      createdAt: Number.isFinite(input.createdAt) ? input.createdAt : Date.now(),
    }
  }

  function cap() {
    if (requests.length <= MAX_REQUESTS) return
    requests = [...requests]
      .sort((left, right) => left.createdAt - right.createdAt)
      .slice(requests.length - MAX_REQUESTS)
  }

  async function load() {
    try {
      await mkdir(directory, { recursive: true })
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      const items = Array.isArray(parsed?.requests) ? parsed.requests : []
      const seen = new Set()
      requests = []
      for (const item of items) {
        const normalized = normalize(item)
        if (normalized === null || seen.has(normalized.requestId)) continue
        seen.add(normalized.requestId)
        requests.push(normalized)
      }
      cap()
    } catch (error) {
      if (error?.code !== 'ENOENT') log(error, 'load the pending request ledger')
      requests = []
    }
  }

  const ready = load()

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
    await writeFile(temporary, JSON.stringify({ version: 1, requests }, null, 2), 'utf8')
    await rename(temporary, file)
  }

  function enqueue(mutator) {
    const run = writes.then(async () => {
      await ready
      const result = mutator()
      await persist()
      return result
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  function add(input) {
    return enqueue(() => {
      const record = normalize(input)
      if (record === null) return null
      const existing = requests.find(item => item.requestId === record.requestId)
      if (existing !== undefined) return { ...existing }
      requests.push(record)
      cap()
      return { ...record }
    })
  }

  function update(input) {
    return enqueue(() => {
      const record = normalize(input)
      if (record === null) return null
      const index = requests.findIndex(item => item.requestId === record.requestId)
      if (index === -1) requests.push(record)
      else requests[index] = record
      cap()
      return { ...record }
    })
  }

  function remove(requestId) {
    return enqueue(() => {
      if (typeof requestId !== 'string' || requestId === '') return 0
      const before = requests.length
      requests = requests.filter(record => record.requestId !== requestId)
      return before - requests.length
    })
  }

  async function list() {
    await writes
    await ready
    return requests.map(record => ({ ...record }))
  }

  return { add, update, remove, list }
}
