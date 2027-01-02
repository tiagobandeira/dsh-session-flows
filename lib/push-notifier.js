/** Event-driven Web Push delivery for approvals, authorizations and replies. */

import { contentText } from './conversation.js'

const DEFAULT_TIMING_MS = {
  approval: 5_000,
  action: 5_000,
  reply: 1_000,
}
const PROMPT_TTL_MS = 24 * 60 * 60 * 1000
const MAX_PROMPTS = 200
const PUSH_TIMEOUT_MS = 15_000
const MAX_TITLE = 120
const MAX_BODY = 240

/**
 * @param {{
 *   store: ReturnType<import('./push-store.js').createPushStore>,
 *   webPush: any,
 *   describeSession: (sessionId: string) => Promise<{ flowId?: string | null, flowIds?: string[], flowName?: string | null, agentName?: string | null }>,
 *   logger?: { warn?: Function, error?: Function },
 *   timing?: Partial<typeof DEFAULT_TIMING_MS>,
 * }} options
 */
export function createPushNotifier({ store, webPush, describeSession, logger, timing }) {
  const delays = { ...DEFAULT_TIMING_MS, ...(timing ?? {}) }
  /** @type {Map<string, any>} */
  const approvals = new Map()
  /** @type {Map<string, any>} */
  const actions = new Map()
  /** @type {Map<string, Map<string, any>>} */
  const promptsBySession = new Map()
  /** @type {Map<string, any>} */
  const promptsByRequest = new Map()
  /** @type {Map<string, number | undefined>} */
  const activeTurn = new Map()
  /** @type {Set<ReturnType<typeof setTimeout>>} */
  const replyTimers = new Set()
  let disposed = false

  function logError(error, action) {
    logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  function warn(error, action) {
    logger?.warn?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  async function status(clientId) {
    return store.status(clientId)
  }

  function updatePresence(clientId, input) {
    return store.updatePresence(clientId, input)
  }

  function observeSessionEvent(session, event) {
    if (disposed || session === null || typeof session !== 'object' || event === null || typeof event !== 'object') return
    try {
      const type = event.type
      const data = event.data
      const sessionId = typeof session.id === 'string' ? session.id : ''
      if (sessionId === '') return

      if (type === 'approval/asked') {
        const id = typeof data?.id === 'string' ? data.id : ''
        if (id === '' || approvals.has(id)) return
        const record = {
          id,
          sessionId,
          toolName: typeof data?.toolName === 'string' ? data.toolName : '',
          createdAt: Date.now(),
          context: null,
          timer: null,
          cancelled: false,
        }
        approvals.set(id, record)
        record.timer = setTimeout(() => {
          record.timer = null
          void deliverApproval(record)
        }, Math.max(0, delays.approval))
        record.timer.unref?.()
        return
      }

      if (type === 'approval/decided') {
        const id = typeof data?.id === 'string' ? data.id : ''
        const record = approvals.get(id)
        if (record === undefined) return
        record.cancelled = true
        if (record.timer !== null) clearTimeout(record.timer)
        approvals.delete(id)
        return
      }

      if (type === 'turn/start') {
        const turn = numberOrUndefined(data?.turn)
        if (turn === undefined) return
        if (promptsBySession.has(sessionId)) activeTurn.set(sessionId, turn)
        return
      }

      if (type === 'user/message') {
        const rpcId = data?.source?.kind === 'user' ? data.source.rpcId : undefined
        if (typeof rpcId !== 'string') return
        const record = promptsByRequest.get(rpcId)
        if (record === undefined || record.sessionId !== sessionId || record.started) return
        record.started = true
        const turn = activeTurn.get(sessionId)
        if (turn !== undefined) record.claimTurn = turn
        return
      }

      if (type === 'assistant/message') {
        const text = contentText(data?.message?.content)
        if (text === '') return
        const turn = numberOrUndefined(data?.turn)
        const records = promptsBySession.get(sessionId)
        if (records === undefined) return
        for (const record of records.values()) {
          if (!record.started) continue
          if (record.claimTurn === undefined && turn !== undefined) record.claimTurn = turn
          if (record.claimTurn === turn) record.assistantText = true
        }
        return
      }

      if (type === 'turn/end') {
        const turn = numberOrUndefined(data?.turn)
        const reason = data?.reason?.kind
        const records = promptsBySession.get(sessionId)
        if (records !== undefined) {
          const finished = []
          for (const record of records.values()) {
            if (!record.started) continue
            if (record.claimTurn === undefined && turn !== undefined) record.claimTurn = turn
            if (record.claimTurn === turn) finished.push(record)
          }
          if (finished.length > 0) {
            if (reason === 'completed') {
              const groups = new Map()
              for (const record of finished) {
                if (record.assistantText !== true) continue
                const key = `${record.flowId ?? ''}\u0000${record.agentName ?? ''}`
                if (!groups.has(key)) groups.set(key, record)
              }
              for (const record of groups.values()) {
                scheduleReply(record)
              }
            }
            for (const record of finished) removePrompt(record)
          }
          if (records.size === 0) promptsBySession.delete(sessionId)
        }
        if (activeTurn.get(sessionId) === turn) activeTurn.delete(sessionId)
        return
      }
    } catch (error) {
      logError(error, 'observe a session event for notifications')
    }
  }

  function numberOrUndefined(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined
  }

  async function deliverApproval(record) {
    if (disposed || record.cancelled) return
    try {
      let context = record.context
      if (context === null) {
        try {
          context = await describeSession(record.sessionId)
        } catch (error) {
          warn(error, 'resolve the session for an approval notification')
          context = {}
        }
        record.context = context
      }
      if (disposed || record.cancelled) return
      const agentName = compact(context?.agentName ?? 'Sessão do DSH', 80)
      const flowName = compact(context?.flowName ?? '', 100)
      const body = flowName === ''
        ? `${agentName} aguarda sua permissão para continuar.`
        : `${agentName} aguarda sua permissão para continuar em ${flowName}.`
      await deliver({
        kind: 'dshPermission',
        title: 'DSH · permissão necessária',
        body,
        tag: `dsh-approval:${record.id}`,
        target: 'dsh',
        flowId: typeof context?.flowId === 'string' ? context.flowId : null,
        flowIds: Array.isArray(context?.flowIds) ? context.flowIds : [],
        sessionId: record.sessionId,
        agentName,
        ttl: 600,
        urgency: 'high',
      })
    } catch (error) {
      warn(error, 'send a permission notification')
    } finally {
      approvals.delete(record.id)
    }
  }

  function onPluginAction(record) {
    if (disposed || record === null || typeof record !== 'object') return
    const id = typeof record.id === 'string' ? record.id : ''
    if (id === '' || actions.has(id)) return
    const pending = { record, createdAt: Date.now(), timer: null, cancelled: false }
    actions.set(id, pending)
    pending.timer = setTimeout(() => {
      pending.timer = null
      void deliverAction(pending)
    }, Math.max(0, delays.action))
    pending.timer.unref?.()
  }

  function onPluginActionSettled(id) {
    if (typeof id !== 'string') return
    const pending = actions.get(id)
    if (pending === undefined) return
    pending.cancelled = true
    if (pending.timer !== null) clearTimeout(pending.timer)
    actions.delete(id)
  }

  async function deliverAction(pending) {
    if (disposed || pending.cancelled) return
    const record = pending.record
    try {
      const source = compact(record.sourceAgentName ?? record.sourceLabel ?? 'Um agente', 80)
      const target = compact(record.targetAgentName ?? record.targetLabel ?? 'outro contato', 80)
      await deliver({
        kind: 'pluginAuthorization',
        title: 'Session flows · autorização pendente',
        body: `${source} quer pedir uma ação a ${target}.`,
        tag: `plugin-action:${record.id}`,
        target: 'approvals',
        flowId: typeof record.flowId === 'string' ? record.flowId : null,
        flowIds: typeof record.flowId === 'string' ? [record.flowId] : [],
        sessionId: typeof record.targetSessionId === 'string' ? record.targetSessionId : null,
        agentName: source,
        actionId: record.id,
        ttl: 600,
        urgency: 'high',
      })
    } catch (error) {
      warn(error, 'send a plugin authorization notification')
    } finally {
      actions.delete(record.id)
    }
  }

  function expectReply(record) {
    if (disposed || record === null || typeof record !== 'object') return
    const requestId = nonEmptyString(record.requestId)
    const sessionId = nonEmptyString(record.sessionId)
    if (requestId === null || sessionId === null) return
    prunePrompts()
    if (promptsByRequest.has(requestId)) return
    if (promptsByRequest.size >= MAX_PROMPTS) {
      const oldest = [...promptsByRequest.values()].sort((left, right) => left.createdAt - right.createdAt)[0]
      if (oldest !== undefined) removePrompt(oldest)
    }
    const entry = {
      requestId,
      sessionId,
      flowId: nonEmptyString(record.flowId),
      flowName: nonEmptyString(record.flowName),
      agentName: nonEmptyString(record.agentName) ?? 'Contato',
      createdAt: Date.now(),
      started: false,
      claimTurn: undefined,
      assistantText: false,
    }
    let map = promptsBySession.get(sessionId)
    if (map === undefined) {
      map = new Map()
      promptsBySession.set(sessionId, map)
    }
    map.set(requestId, entry)
    promptsByRequest.set(requestId, entry)
  }

  function cancelReply(requestId) {
    const record = promptsByRequest.get(requestId)
    if (record !== undefined) removePrompt(record)
  }

  function removePrompt(record) {
    promptsByRequest.delete(record.requestId)
    const map = promptsBySession.get(record.sessionId)
    if (map === undefined) return
    map.delete(record.requestId)
    if (map.size === 0) promptsBySession.delete(record.sessionId)
  }

  function prunePrompts() {
    const now = Date.now()
    for (const record of [...promptsByRequest.values()]) {
      if (now - record.createdAt > PROMPT_TTL_MS) removePrompt(record)
    }
  }

  function scheduleReply(record) {
    const timer = setTimeout(() => {
      replyTimers.delete(timer)
      if (disposed) return
      const agentName = compact(record.agentName ?? 'Contato', 80)
      const flowName = compact(record.flowName ?? '', 100)
      const body = flowName === '' ? 'Toque para abrir a conversa.' : `${flowName} · toque para abrir a conversa.`
      void deliver({
        kind: 'reply',
        title: `${agentName} respondeu`,
        body,
        tag: `reply:${record.sessionId}`,
        target: 'conversation',
        flowId: record.flowId,
        flowIds: record.flowId === null ? [] : [record.flowId],
        sessionId: record.sessionId,
        agentName,
        ttl: 3600,
        urgency: 'normal',
      }).catch((error) => warn(error, 'send a reply notification'))
    }, Math.max(0, delays.reply))
    timer.unref?.()
    replyTimers.add(timer)
  }

  async function deliver(event) {
    if (disposed) return
    const devices = await store.listDevices()
    if (devices.length === 0) return
    const notifications = devices.filter(device => shouldNotifyDevice(device, event))
    if (notifications.length === 0) return
    const vapidDetails = await store.vapidDetails()
    const payload = JSON.stringify(buildPayload(event))
    await Promise.all(notifications.map(async (device) => {
      try {
        await webPush.sendNotification(device.subscription, payload, {
          vapidDetails,
          TTL: event.ttl,
          urgency: event.urgency,
          timeout: PUSH_TIMEOUT_MS,
        })
      } catch (error) {
        const status = typeof error?.statusCode === 'number' ? error.statusCode : null
        if (status === 404 || status === 410) {
          try {
            await store.removeSubscription(device.clientId)
          } catch (removeError) {
            warn(removeError, 'remove an expired push subscription')
          }
        } else {
          warn(error, `send a push notification${status === null ? '' : ` (HTTP ${status})`}`)
        }
      }
    }))
  }

  function shouldNotifyDevice(device, event) {
    if (device.subscription === null || device.preferences.enabled !== true) return false
    if (device.preferences.categories[event.kind] !== true) return false
    if (event.flowId !== null && device.preferences.mutedFlowIds.includes(event.flowId)) return false
    const presence = store.presenceOf(device.clientId)
    if (presence === null || presence.visible !== true) return true
    if (event.kind === 'reply') return presence.sessionId !== event.sessionId
    if (event.kind === 'pluginAuthorization') {
      return !(presence.view === 'approvals' && presence.flowId === event.flowId)
    }
    if (event.kind === 'dshPermission') {
      if (presence.view !== 'approvals' || presence.flowId === null) return true
      return !(Array.isArray(event.flowIds) && event.flowIds.includes(presence.flowId))
    }
    return true
  }

  function buildPayload(event) {
    return {
      version: 1,
      kind: event.kind,
      title: compact(event.title, MAX_TITLE),
      body: compact(event.body, MAX_BODY),
      tag: compact(event.tag, 120),
      timestamp: Date.now(),
      data: {
        kind: event.kind,
        target: event.target,
        flowId: event.flowId ?? null,
        sessionId: event.sessionId ?? null,
        agentName: event.agentName ?? null,
        actionId: event.actionId ?? null,
      },
    }
  }

  async function sendTest(clientId) {
    if (disposed) throw new Error('push-notifier-disposed')
    const device = await store.getDevice(clientId)
    if (device === undefined || device.subscription === null || device.preferences.enabled !== true) {
      throw new Error('push-not-enabled')
    }
    const vapidDetails = await store.vapidDetails()
    const payload = JSON.stringify({
      version: 1,
      kind: 'test',
      title: 'Teste do Session flows',
      body: 'Este é um aviso de teste neste aparelho.',
      tag: 'session-flows-test',
      timestamp: Date.now(),
      data: {
        kind: 'test',
        target: 'notifications',
        flowId: null,
        sessionId: null,
        agentName: null,
        actionId: null,
      },
    })
    await webPush.sendNotification(device.subscription, payload, {
      vapidDetails,
      TTL: 60,
      urgency: 'normal',
      timeout: PUSH_TIMEOUT_MS,
    })
  }

  function updatePreferences(clientId, patch) {
    return store.updatePreferences(clientId, patch)
  }

  function subscribe(clientId, subscription) {
    return store.subscribe(clientId, subscription)
  }

  function removeSubscription(clientId) {
    return store.removeSubscription(clientId)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const record of approvals.values()) {
      if (record.timer !== null) clearTimeout(record.timer)
    }
    approvals.clear()
    for (const pending of actions.values()) {
      if (pending.timer !== null) clearTimeout(pending.timer)
    }
    actions.clear()
    for (const timer of replyTimers) clearTimeout(timer)
    replyTimers.clear()
    promptsBySession.clear()
    promptsByRequest.clear()
    activeTurn.clear()
  }

  return {
    status,
    updatePresence,
    observeSessionEvent,
    onPluginAction,
    onPluginActionSettled,
    expectReply,
    cancelReply,
    sendTest,
    updatePreferences,
    subscribe,
    removeSubscription,
    dispose,
  }
}

function compact(value, limit) {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (text.length <= limit) return text
  return `${text.slice(0, Math.max(0, limit - 1))}…`
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}
