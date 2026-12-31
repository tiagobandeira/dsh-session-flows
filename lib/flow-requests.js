/** Track asynchronous agent-to-agent questions and route the target's answer back. */

import { contentText } from './conversation.js'
import {
  createFlowRequestId,
  enqueueFlowMessage,
  enqueueFlowReply,
} from './flow-messages.js'

const EMPTY_ANSWER = 'A sessão de destino encerrou o turno sem produzir uma resposta textual.'
const RECOVERY_MAX_MESSAGES = 500
const RECOVERY_MAX_PAGES = 5
const RETRY_DELAYS = [5_000, 15_000, 60_000]

/**
 * @param {{
 *   ctx: import('@deepseek-ai/cordis').Context,
 *   notifications?: any,
 *   requestStore?: any,
 *   activity?: any,
 *   activeFlow?: { get(sessionId: string): string | null, set(sessionId: string, flowId: string): boolean },
 * }} options
 * @returns {{
 *   ready: Promise<void>,
 *   ask(options: { sourceSessionId: string, targetSessionId: string, flowId?: string, flowName: string, sourceLabel: string, targetLabel: string, sourceAgentName?: string, targetAgentName?: string, activityKind?: string, text: string, wait?: boolean, signal?: AbortSignal }): Promise<{ requestId: string, answer?: Promise<string> }>,
 *   observe(session: any, event: any): void,
 *   discard(agent: any, message: any): void,
 *   recover(): Promise<void>,
 *   pending(): Array<any>,
 *   dispose(): void,
 * }}
 */
export function createFlowRequestTracker({ ctx, notifications, requestStore, activity, activeFlow }) {
  /** @type {Map<string, any>} */
  const pendingById = new Map()
  /** @type {Map<string, Set<string>>} */
  const pendingByTarget = new Map()
  /** @type {Map<string, number>} */
  const currentTurn = new Map()
  /** @type {Map<string, string>} */
  const activeByTarget = new Map()
  /** @type {Set<string>} */
  const finishing = new Set()
  /** @type {Set<string>} */
  const recovering = new Set()
  /** @type {Set<ReturnType<typeof setTimeout>>} */
  const timers = new Set()
  /** @type {Map<string, ReturnType<typeof setTimeout>>} */
  const retryTimers = new Map()
  /** @type {Map<string, number>} */
  const retryAttempts = new Map()
  /** @type {Map<string, (answer: string) => void>} */
  const waiters = new Map()
  let disposed = false

  function log(error, action) {
    ctx.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  function addPending(record) {
    pendingById.set(record.requestId, record)
    let targets = pendingByTarget.get(record.targetSessionId)
    if (targets === undefined) {
      targets = new Set()
      pendingByTarget.set(record.targetSessionId, targets)
    }
    targets.add(record.requestId)
  }

  function deletePending(record) {
    pendingById.delete(record.requestId)
    const targets = pendingByTarget.get(record.targetSessionId)
    if (targets === undefined) return
    targets.delete(record.requestId)
    if (targets.size === 0) pendingByTarget.delete(record.targetSessionId)
  }

  function scheduleTimer(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      if (!disposed) callback()
    }, delay)
    timer.unref?.()
    timers.add(timer)
    return timer
  }

  async function persistRecord(record) {
    if (requestStore === undefined) return
    try {
      await requestStore.update(record)
    } catch (error) {
      log(error, `persist pending request "${record.requestId}"`)
    }
  }

  async function removePersisted(requestId) {
    if (requestStore === undefined) return
    try {
      await requestStore.remove(requestId)
    } catch (error) {
      log(error, `remove finished request "${requestId}" from the ledger`)
    }
  }

  function scheduleRetry(record) {
    const attempts = retryAttempts.get(record.requestId) ?? 0
    if (attempts >= RETRY_DELAYS.length) return
    if (retryTimers.has(record.requestId)) return
    retryAttempts.set(record.requestId, attempts + 1)
    const delay = RETRY_DELAYS[attempts]
    const timer = scheduleTimer(() => {
      retryTimers.delete(record.requestId)
      void finish(record)
    }, delay)
    retryTimers.set(record.requestId, timer)
  }

  async function deliver(record) {
    if (disposed) return false
    const answer = record.answerText.trim() === '' ? EMPTY_ANSWER : record.answerText.trim()
    if (typeof record.flowId === 'string' && record.flowId !== '') {
      activeFlow?.set(record.sourceSessionId, record.flowId)
    }
    try {
      const accepted = await enqueueFlowReply({
        sessionController: ctx.sessionController,
        sessionId: record.sourceSessionId,
        flowName: record.flowName,
        fromLabel: record.targetLabel,
        toLabel: record.sourceLabel,
        text: answer,
        requestId: record.replyRequestId,
        signal: AbortSignal.timeout(20_000),
      })
      try {
        await notifications?.add({
          id: accepted.requestId,
          sessionId: record.sourceSessionId,
          kind: 'reply',
          flowName: record.flowName,
          from: record.targetLabel,
          to: record.sourceLabel,
          createdAt: Date.now(),
        })
      } catch (error) {
        log(error, 'register a delivered reply in the notification inbox')
      }
      await recordReply(record)
      return true
    } catch (error) {
      log(error, `deliver the answer from "${record.targetLabel}" to "${record.sourceLabel}"`)
      return false
    }
  }

  async function recordReply(record) {
    try {
      await activity?.record({
        flowId: record.flowId,
        flowName: record.flowName,
        kind: 'reply',
        actor: record.targetLabel,
        actorAgent: record.targetAgentName,
        target: record.sourceLabel,
        targetAgent: record.sourceAgentName,
        sourceSessionId: record.sourceSessionId,
        targetSessionId: record.targetSessionId,
        requestId: record.requestId,
        text: record.answerText,
      })
    } catch (error) {
      log(error, 'record a flow reply in the activity timeline')
    }
  }

  async function finish(record) {
    if (disposed || finishing.has(record.requestId) || !pendingById.has(record.requestId)) return
    finishing.add(record.requestId)
    try {
      if (record.answerText.trim() === '') record.answerText = EMPTY_ANSWER
      const waiter = record.wait === true ? waiters.get(record.requestId) : undefined
      if (waiter !== undefined) {
        waiters.delete(record.requestId)
        deletePending(record)
        const retry = retryTimers.get(record.requestId)
        if (retry !== undefined) {
          clearTimeout(retry)
          retryTimers.delete(record.requestId)
        }
        await removePersisted(record.requestId)
        await recordReply(record)
        waiter(record.answerText.trim())
        return
      }
      if (typeof record.replyRequestId !== 'string' || record.replyRequestId === '') {
        record.replyRequestId = createFlowRequestId('reply')
      }
      await persistRecord(record)
      const delivered = await deliver(record)
      if (!delivered) {
        scheduleRetry(record)
        return
      }
      retryAttempts.delete(record.requestId)
      deletePending(record)
      const retry = retryTimers.get(record.requestId)
      if (retry !== undefined) {
        clearTimeout(retry)
        retryTimers.delete(record.requestId)
      }
      await removePersisted(record.requestId)
    } catch (error) {
      log(error, `finish pending request "${record.requestId}"`)
    } finally {
      finishing.delete(record.requestId)
    }
  }

  function eventRecords(page) {
    const events = []
    for (const record of page?.records ?? []) {
      const event = record?.type === 'event' ? record.event : record
      if (event !== null && typeof event === 'object' && typeof event.type === 'string') {
        events.push(event)
      }
    }
    return events
  }

  function findAskIndex(events, requestId) {
    return events.findIndex(event => (
      event.type === 'user/message'
      && event.data?.source?.kind === 'user'
      && event.data.source.rpcId === requestId
    ))
  }

  async function readRecoveryEvents(sessionId, requestId) {
    let beforeSeq
    const pages = []
    for (let pageIndex = 0; pageIndex < RECOVERY_MAX_PAGES; pageIndex += 1) {
      const page = await ctx.sessionController.events({
        address: { kind: 'session', sessionId },
        maxMessages: RECOVERY_MAX_MESSAGES,
        ...(beforeSeq === undefined ? {} : { beforeSeq }),
      }, AbortSignal.timeout(15_000))
      const events = eventRecords(page)
      pages.unshift(events)
      if (findAskIndex(pages.flat(), requestId) !== -1 || page?.hasMore !== true) break
      if (events.length === 0) break
      const oldestSeq = events.reduce((minimum, event) => (
        typeof event.seq === 'number' ? Math.min(minimum, event.seq) : minimum
      ), Number.POSITIVE_INFINITY)
      if (!Number.isFinite(oldestSeq) || oldestSeq === beforeSeq) break
      beforeSeq = oldestSeq
    }
    return pages.flat()
  }

  function answerFromEvents(events, askIndex) {
    let answerText = ''
    for (let index = askIndex + 1; index < events.length; index += 1) {
      const event = events[index]
      if (event.type === 'assistant/message') {
        const text = contentText(event.data?.message?.content)
        if (text !== '') answerText = text
        continue
      }
      if (event.type === 'turn/end') {
        return { complete: true, answerText, turn: turnBefore(events, askIndex) }
      }
    }
    return { complete: false, answerText, turn: turnBefore(events, askIndex) }
  }

  function turnBefore(events, askIndex) {
    for (let index = askIndex - 1; index >= 0; index -= 1) {
      if (events[index].type === 'turn/start') {
        return Number.isFinite(events[index].data?.turn) ? events[index].data.turn : undefined
      }
    }
    return undefined
  }

  async function restoreAsk(record) {
    if (record.requestText.trim() === '') return
    if (typeof record.flowId === 'string' && record.flowId !== '') {
      activeFlow?.set(record.targetSessionId, record.flowId)
    }
    try {
      await enqueueFlowMessage({
        sessionController: ctx.sessionController,
        sessionId: record.targetSessionId,
        flowName: record.flowName,
        fromLabel: record.sourceLabel,
        toLabel: record.targetLabel,
        text: record.requestText,
        kind: 'ask',
        requestId: record.requestId,
        signal: AbortSignal.timeout(20_000),
      })
    } catch (error) {
      log(error, `restore pending request "${record.requestId}"`)
    }
  }

  async function recoverRecord(record, recheck = false) {
    if (
      disposed
      || !pendingById.has(record.requestId)
      || recovering.has(record.requestId)
    ) return
    recovering.add(record.requestId)
    try {
      if (typeof record.replyRequestId === 'string' && record.replyRequestId !== '') {
        await finish(record)
        return
      }
      const events = await readRecoveryEvents(record.targetSessionId, record.requestId)
      if (disposed || !pendingById.has(record.requestId)) return
      const askIndex = findAskIndex(events, record.requestId)
      if (askIndex === -1) {
        await restoreAsk(record)
        return
      }
      const answer = answerFromEvents(events, askIndex)
      record.answerText = answer.answerText
      if (answer.complete) {
        await finish(record)
        return
      }
      if (answer.turn !== undefined) record.claimTurn = answer.turn
      activeByTarget.set(record.targetSessionId, record.requestId)
      if (answer.turn !== undefined) currentTurn.set(record.targetSessionId, answer.turn)
      if (!recheck) {
        scheduleTimer(() => {
          void recoverRecord(record, true)
        }, 1_000)
      }
    } catch (error) {
      log(error, `recover pending request "${record.requestId}"`)
    } finally {
      recovering.delete(record.requestId)
    }
  }

  async function recover() {
    await ready
    if (disposed) return
    for (const record of [...pendingById.values()]) {
      if (disposed) return
      await recoverRecord(record)
    }
  }

  async function ask(options) {
    await ready
    if (disposed) throw new Error('flow request tracker is disposed')
    const requestId = createFlowRequestId('ask')
    let answer
    if (options.wait === true) {
      answer = new Promise((resolve) => {
        waiters.set(requestId, resolve)
      })
    }
    const record = {
      requestId,
      sourceSessionId: options.sourceSessionId,
      targetSessionId: options.targetSessionId,
      ...(typeof options.flowId === 'string' && options.flowId !== '' ? { flowId: options.flowId } : {}),
      flowName: options.flowName,
      sourceLabel: options.sourceLabel,
      targetLabel: options.targetLabel,
      sourceAgentName: options.sourceAgentName ?? '',
      targetAgentName: options.targetAgentName ?? '',
      requestText: options.text,
      answerText: '',
      ...(options.wait === true ? { wait: true } : {}),
      createdAt: Date.now(),
    }
    addPending(record)
    if (typeof options.flowId === 'string' && options.flowId !== '') {
      activeFlow?.set(options.targetSessionId, options.flowId)
    }
    if (requestStore !== undefined) {
      try {
        await requestStore.add(record)
      } catch (error) {
        log(error, `persist pending request "${requestId}"`)
      }
    }
    try {
      await enqueueFlowMessage({
        sessionController: ctx.sessionController,
        sessionId: record.targetSessionId,
        flowName: record.flowName,
        fromLabel: record.sourceLabel,
        toLabel: record.targetLabel,
        text: options.text,
        kind: 'ask',
        requestId,
        signal: options.signal,
      })
    } catch (error) {
      deletePending(record)
      waiters.delete(requestId)
      await removePersisted(requestId)
      throw error
    }
    try {
      await notifications?.add({
        id: requestId,
        sessionId: record.targetSessionId,
        kind: 'request',
        flowName: record.flowName,
        from: record.sourceLabel,
        to: record.targetLabel,
        createdAt: record.createdAt,
      })
    } catch (error) {
      log(error, 'register a pending flow request in the notification inbox')
    }
    try {
      await activity?.record({
        flowId: record.flowId,
        flowName: record.flowName,
        kind: options.activityKind ?? 'ask',
        actor: record.sourceLabel,
        actorAgent: record.sourceAgentName,
        target: record.targetLabel,
        targetAgent: record.targetAgentName,
        sourceSessionId: record.sourceSessionId,
        targetSessionId: record.targetSessionId,
        requestId,
        text: record.requestText,
        createdAt: record.createdAt,
      })
    } catch (error) {
      log(error, 'record a flow request in the activity timeline')
    }
    return answer === undefined ? { requestId } : { requestId, answer }
  }

  function observe(session, event) {
    if (disposed || pendingByTarget.size === 0) return
    const type = event?.type
    const data = event?.data
    if (type === 'turn/start') {
      if (pendingByTarget.has(session.id)) currentTurn.set(session.id, data?.turn)
      return
    }
    if (type === 'turn/end') {
      const turn = data?.turn
      const activeId = activeByTarget.get(session.id)
      const active = activeId === undefined ? undefined : pendingById.get(activeId)
      if (active !== undefined && (active.claimTurn === undefined || active.claimTurn === turn)) {
        activeByTarget.delete(session.id)
        void finish(active)
      }
      if (currentTurn.get(session.id) === turn) currentTurn.delete(session.id)
      return
    }
    if (type === 'user/message') {
      const rpcId = data?.source?.kind === 'user' ? data.source.rpcId : undefined
      if (typeof rpcId !== 'string') return
      const record = pendingById.get(rpcId)
      if (record === undefined || record.targetSessionId !== session.id) return
      record.claimTurn = currentTurn.get(session.id)
      record.answerText = ''
      activeByTarget.set(session.id, record.requestId)
      return
    }
    if (type === 'assistant/message') {
      const activeId = activeByTarget.get(session.id)
      if (activeId === undefined) return
      const active = pendingById.get(activeId)
      if (active === undefined) {
        activeByTarget.delete(session.id)
        return
      }
      const turn = data?.turn
      if (active.claimTurn !== undefined && turn !== active.claimTurn) return
      const text = contentText(data?.message?.content)
      if (text !== '') active.answerText = text
    }
  }

  function discard(agent, message) {
    if (disposed) return
    const rpcId = message?.source?.kind === 'user' ? message.source.rpcId : undefined
    if (typeof rpcId !== 'string') return
    const record = pendingById.get(rpcId)
    if (record === undefined || record.targetSessionId !== agent?.id) return
    if (activeByTarget.get(agent.id) === record.requestId) return
    const retry = retryTimers.get(record.requestId)
    if (retry !== undefined) {
      clearTimeout(retry)
      retryTimers.delete(record.requestId)
    }
    retryAttempts.delete(record.requestId)
    deletePending(record)
    void removePersisted(record.requestId)
  }

  function pending() {
    return [...pendingById.values()].map(record => ({
      requestId: record.requestId,
      sourceSessionId: record.sourceSessionId,
      targetSessionId: record.targetSessionId,
      flowId: record.flowId,
      flowName: record.flowName,
      sourceLabel: record.sourceLabel,
      targetLabel: record.targetLabel,
      createdAt: record.createdAt,
    }))
  }

  function dispose() {
    disposed = true
    for (const timer of timers) clearTimeout(timer)
    for (const timer of retryTimers.values()) clearTimeout(timer)
    timers.clear()
    retryTimers.clear()
    retryAttempts.clear()
    pendingById.clear()
    pendingByTarget.clear()
    currentTurn.clear()
    activeByTarget.clear()
    for (const resolve of waiters.values()) resolve(EMPTY_ANSWER)
    waiters.clear()
    finishing.clear()
    recovering.clear()
  }

  const ready = (async () => {
    if (requestStore === undefined) return
    try {
      const records = await requestStore.list()
      for (const record of records) {
        if (disposed) return
        if (!pendingById.has(record.requestId)) addPending(record)
      }
    } catch (error) {
      log(error, 'load pending flow requests')
    }
  })()

  void ready.then(() => {
    if (!disposed) return recover()
  }).catch((error) => {
    log(error, 'recover pending flow requests')
  })

  return { ready, ask, observe, discard, recover, pending, dispose }
}
