/** Host half of the session-flow panel: reads workflow definitions and their Session metadata. */

import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as webPush from 'web-push'

import { deleteFlow, loadFlows, saveFlow } from './lib/flows.js'
import { collectFlowMemberships } from './lib/bindings.js'
import { createActiveFlowStore } from './lib/active-flow.js'
import { createFlowSession, listFlowCatalog } from './lib/flow-admin.js'
import { generateFlowProposal } from './lib/ai-flow.js'
import { createModelStore } from './lib/models.js'
import { createExploreStore, generateExploreSuggestion } from './lib/explore.js'
import { createPwaQrSvg } from './lib/pwa-qr.js'
import {
  buildManualRemoteActivation,
  detectTailscale,
  isRemoteActivationActive,
  readRemoteActivationState,
  startRemoteActivation,
} from './lib/remote-activation.js'
import {
  isManagedFlowMessage,
  MAX_MESSAGE_LENGTH,
} from './lib/flow-messages.js'
import { createFlowNotificationStore } from './lib/flow-notifications.js'
import { createFlowRequestStore } from './lib/flow-request-store.js'
import { createFlowRequestTracker } from './lib/flow-requests.js'
import { createFlowActionApprovalStore } from './lib/flow-actions.js'
import { createFlowActivityStore } from './lib/flow-activity.js'
import { saveFlowInstructions } from './lib/instructions.js'
import { contentText, queueEntries, readConversation } from './lib/conversation.js'
import { ACTION_TOOL, ASK_TOOL, createFlowToolManager, SEND_TOOL } from './lib/agent-tools.js'
import { createFlowPromptManager } from './lib/prompts.js'
import { resolveFlowSessions } from './lib/resolve.js'
import { ensureFlowsDirectory, resolveFlowsDirectory } from './lib/storage.js'
import { createPushNotifier } from './lib/push-notifier.js'
import { createPushStore } from './lib/push-store.js'
import { startDshEdgeProxy } from './edge-proxy.js'

const ROUTE = '/api/session-flows'
const PWA_ROUTE = '/session-flows-app'
const PWA_STATUS_PATH = `${ROUTE}/pwa-status`
const PWA_QR_PATH = `${ROUTE}/pwa-qr`
const REMOTE_STATUS_PATH = `${ROUTE}/remote-status`
const REMOTE_ACTIVATE_PATH = `${ROUTE}/remote-activate`
const REMOTE_DISABLE_PATH = `${ROUTE}/remote-disable`
const PWA_DIRECTORY = path.resolve(fileURLToPath(new URL('./pwa/dist/', import.meta.url)))
const PWA_CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
])
const PWA_SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}
const EVENTS_PATH = `${ROUTE}/events`
const CONVERSATION_PATH = `${ROUTE}/conversation`
const FLOWS_PATH = `${ROUTE}/flows`
const DELETE_FLOW_PATH = `${ROUTE}/flows/delete`
const SESSIONS_PATH = `${ROUTE}/sessions`
const GENERATE_PATH = `${ROUTE}/generate`
const MODELS_PATH = `${ROUTE}/models`
const EXPLORE_PATH = `${ROUTE}/explore`
const EXPLORE_JOB_PATH = `${ROUTE}/explore/job`
const EXPLORE_CANCEL_PATH = `${ROUTE}/explore/cancel`
const EXPLORE_DISCARD_PATH = `${ROUTE}/explore/discard`
const ACTIONS_DECIDE_PATH = `${ROUTE}/actions/decide`
const CATALOG_PATH = `${ROUTE}/catalog`
const ACTIVITY_PATH = `${ROUTE}/activity`
const INSTRUCTIONS_PATH = `${ROUTE}/instructions`
const PROMPT_PATH = `${ROUTE}/prompt`
const QUEUE_PATH = `${ROUTE}/queue`
const NOTIFICATIONS_PATH = `${ROUTE}/notifications`
const NOTIFICATIONS_READ_PATH = `${ROUTE}/notifications/read`
const PUSH_STATUS_PATH = `${ROUTE}/push/status`
const PUSH_SUBSCRIBE_PATH = `${ROUTE}/push/subscribe`
const PUSH_PREFERENCES_PATH = `${ROUTE}/push/preferences`
const PUSH_PRESENCE_PATH = `${ROUTE}/push/presence`
const PUSH_TEST_PATH = `${ROUTE}/push/test`
const CONVERSATION_EVENTS = new Set(['user/message', 'assistant/message', 'session/title'])
const INBOX_EVENTS = ['agent/inbox/inserted', 'agent/inbox/claimed', 'agent/inbox/discarded']
const INSTRUCTIONS_ACTION = 'save-instructions'
const SAVE_FLOW_ACTION = 'save-flow'
const DELETE_FLOW_ACTION = 'delete-flow'
const CREATE_SESSION_ACTION = 'create-session'
const GENERATE_ACTION = 'generate-flow'
const SAVE_MODEL_ACTION = 'save-model'
const EXPLORE_ACTION = 'explore'
const CANCEL_EXPLORE_ACTION = 'cancel-explore'
const DISCARD_SUGGESTION_ACTION = 'discard-suggestion'
const DECIDE_ACTION = 'decide-action'
const CHAT_ACTION = 'send-chat-message'
const CANCEL_ACTION = 'cancel-queued-message'
const READ_NOTIFICATIONS_ACTION = 'read-notifications'
const SUBSCRIBE_PUSH_ACTION = 'subscribe-push'
const SAVE_PUSH_PREFERENCES_ACTION = 'save-push-preferences'
const PUSH_PRESENCE_ACTION = 'push-presence'
const TEST_PUSH_ACTION = 'test-push'
const ACTIVATE_REMOTE_ACTION = 'activate-remote-device'
const DISABLE_REMOTE_ACTION = 'disable-remote-device'
const CHAT_REQUEST_PREFIX = 'session-flows:chat:'
const MAX_INSTRUCTIONS_BODY_BYTES = 1024 * 1024
const MAX_CHAT_BODY_BYTES = 256 * 1024
const MAX_CANCEL_BODY_BYTES = 16 * 1024
const MAX_NOTIFICATIONS_BODY_BYTES = 16 * 1024
const MAX_FLOW_BODY_BYTES = 1024 * 1024
const MAX_SESSION_BODY_BYTES = 16 * 1024
const MAX_GENERATE_BODY_BYTES = 2 * 1024 * 1024
const MAX_MODEL_BODY_BYTES = 512 * 1024
const MAX_EXPLORE_BODY_BYTES = 16 * 1024
const MAX_ACTION_BODY_BYTES = 8 * 1024
const MAX_PUSH_SUBSCRIBE_BODY_BYTES = 16 * 1024
const MAX_PUSH_PREFERENCES_BODY_BYTES = 64 * 1024
const MAX_PUSH_PRESENCE_BODY_BYTES = 4 * 1024
const MAX_PUSH_TEST_BODY_BYTES = 4 * 1024
const POST_PATHS = new Set([
  INSTRUCTIONS_PATH,
  FLOWS_PATH,
  DELETE_FLOW_PATH,
  SESSIONS_PATH,
  GENERATE_PATH,
  MODELS_PATH,
  EXPLORE_PATH,
  EXPLORE_CANCEL_PATH,
  EXPLORE_DISCARD_PATH,
  ACTIONS_DECIDE_PATH,
  PROMPT_PATH,
  QUEUE_PATH,
  NOTIFICATIONS_READ_PATH,
  PUSH_SUBSCRIBE_PATH,
  PUSH_PREFERENCES_PATH,
  PUSH_PRESENCE_PATH,
  PUSH_TEST_PATH,
  REMOTE_ACTIVATE_PATH,
  REMOTE_DISABLE_PATH,
])

export const inject = ['agents', 'connection', 'sessionController', 'sessionQuery', 'webServer', 'workspaceRegistry']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ flowsDir?: string } | undefined} config
 */
export function apply(ctx, config) {
  const flowsDirectory = resolveFlowsDirectory(config?.flowsDir)
  const directoryReady = ensureFlowsDirectory(flowsDirectory)
    .catch((error) => {
      ctx.logger?.error?.(`session-flows: could not prepare flow directory: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
    })
  const subscribers = new Set()
  let watchedSessions = new Set()
  const flowToolCalls = new Map()
  const statusSnapshots = new Map()
  const statusRefreshing = new Set()
  const statusRefreshTimers = new Map()
  const activeFlow = createActiveFlowStore()
  const pushStore = createPushStore({
    flowsDirectory,
    logger: ctx.logger,
    webPush,
  })
  const pushNotifier = createPushNotifier({
    store: pushStore,
    webPush,
    describeSession: describePushSession,
    logger: ctx.logger,
  })
  let edgeProxyServer = null
  let remoteShutdownScheduled = false
  const modelStore = createModelStore({ flowsDirectory, ctx })
  const exploreStore = createExploreStore({ flowsDirectory, ctx })
  const exploreJobs = new Map()

  const promptManager = createFlowPromptManager({ ctx, flowsDirectory, activeFlow })
  const notifications = createFlowNotificationStore({
    ctx,
    flowsDirectory,
    onChange: () => broadcast({ type: 'notifications' }),
  })
  const actionApprovals = createFlowActionApprovalStore({
    onChange: () => broadcast({ type: 'notifications' }),
    onPending: (record) => {
      pushNotifier.onPluginAction(record)
    },
    onSettled: (id) => {
      pushNotifier.onPluginActionSettled(id)
    },
  })
  const activity = createFlowActivityStore({
    ctx,
    flowsDirectory,
    onChange: () => broadcast({ type: 'activity' }),
  })
  const requestStore = createFlowRequestStore({ ctx, flowsDirectory })
  const requestTracker = createFlowRequestTracker({ ctx, notifications, requestStore, activeFlow, activity })
  const toolManager = createFlowToolManager({
    ctx,
    flowsDirectory,
    requestTracker,
    notifications,
    actionApprovals,
    activity,
    activeFlow,
  })
  let instructionWrites = Promise.resolve()

  void directoryReady.then(() => Promise.all([promptManager.sync(), toolManager.sync()]))

  ctx.on('agent/created', async ({ agent }) => {
    await Promise.all([promptManager.sync([agent]), toolManager.sync([agent])])
  })
  ctx.on('agent/disposed', ({ agent }) => {
    promptManager.remove(agent)
    toolManager.remove(agent)
  })
  ctx.effect(() => () => promptManager.dispose(), 'session-flows: dispose prompt sections')
  ctx.effect(() => () => toolManager.dispose(), 'session-flows: dispose flow tools')
  ctx.effect(() => () => requestTracker.dispose(), 'session-flows: dispose flow request trackers')
  ctx.effect(() => () => actionApprovals.dispose(), 'session-flows: dispose action approvals')
  ctx.effect(() => () => activity.dispose(), 'session-flows: dispose flow activity')
  ctx.effect(() => () => activeFlow.dispose(), 'session-flows: dispose active flow state')
  ctx.effect(() => () => pushNotifier.dispose(), 'session-flows: dispose push notifier')
  ctx.effect(() => () => pushStore.dispose(), 'session-flows: dispose push presence')

  function broadcast(payload) {
    if (subscribers.size === 0) return
    const frame = `data: ${JSON.stringify(payload)}\n\n`
    for (const subscriber of [...subscribers]) {
      try {
        subscriber.res.write(frame)
      } catch {
        closeSubscriber(subscriber, true)
      }
    }
  }

  function closeSubscriber(subscriber, endResponse) {
    if (!subscribers.delete(subscriber)) return
    clearInterval(subscriber.timer)
    if (endResponse) {
      try {
        subscriber.res.end()
      } catch {
        // The connection is already gone.
      }
    }
  }

  function openEvents(req, res) {
    res.writeHead(200, {
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Content-Type': 'text/event-stream; charset=utf-8',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders?.()
    res.write('retry: 3000\n\n: connected\n\n')

    const subscriber = {
      res,
      timer: setInterval(() => {
        try {
          res.write(': ping\n\n')
        } catch {
          closeSubscriber(subscriber, true)
        }
      }, 20_000),
    }
    subscribers.add(subscriber)
    pollSessionStatuses()
    res.on('close', () => closeSubscriber(subscriber, false))
    res.on('error', () => closeSubscriber(subscriber, true))
  }

  async function refreshSessionStatus(sessionId) {
    if (!watchedSessions.has(sessionId) || statusRefreshing.has(sessionId)) return
    const live = ctx.agents.get(sessionId)
    if (live === undefined) {
      const previous = statusSnapshots.get(sessionId)
      const next = { running: false, pendingInput: [], stale: false, checkedAt: Date.now() }
      const changed = previous === undefined
        || previous.running !== false
        || (previous.pendingInput?.length ?? 0) !== 0
        || previous.stale === true
      statusSnapshots.set(sessionId, next)
      if (changed) broadcast({ type: 'status', sessionId, running: false, pendingInput: [], stale: false, at: next.checkedAt })
      return
    }
    statusRefreshing.add(sessionId)
    try {
      const state = await ctx.sessionController.state({ sessionId }, AbortSignal.timeout(5_000))
      const running = state?.running === true
      const pendingInput = Array.isArray(state?.pendingInput) ? state.pendingInput : []
      const previous = statusSnapshots.get(sessionId)
      const changed = previous === undefined
        || previous.running !== running
        || JSON.stringify(previous.pendingInput) !== JSON.stringify(pendingInput)
        || previous.stale === true
      const next = { running, pendingInput, stale: false, checkedAt: Date.now() }
      statusSnapshots.set(sessionId, next)
      if (changed) broadcast({ type: 'status', sessionId, running, pendingInput, stale: false, at: next.checkedAt })
    } catch {
      const previous = statusSnapshots.get(sessionId)
      const next = {
        running: previous?.running ?? live.status === 'running',
        pendingInput: previous?.pendingInput ?? [],
        stale: true,
        checkedAt: Date.now(),
      }
      const changed = previous === undefined || previous.stale !== true
      statusSnapshots.set(sessionId, next)
      if (changed) broadcast({ type: 'status', sessionId, running: next.running, pendingInput: next.pendingInput, stale: true, at: next.checkedAt })
    } finally {
      statusRefreshing.delete(sessionId)
    }
  }

  function scheduleStatusRefresh(sessionId) {
    if (!watchedSessions.has(sessionId)) return
    const existing = statusRefreshTimers.get(sessionId)
    if (existing !== undefined) clearTimeout(existing)
    const timer = setTimeout(() => {
      statusRefreshTimers.delete(sessionId)
      void refreshSessionStatus(sessionId)
    }, 250)
    timer.unref?.()
    statusRefreshTimers.set(sessionId, timer)
  }

  function pollSessionStatuses() {
    if (subscribers.size === 0) return
    for (const sessionId of watchedSessions) void refreshSessionStatus(sessionId)
  }

  ctx.on('api-session/status', (sessionId, running) => {
    if (!watchedSessions.has(sessionId)) return
    const previous = statusSnapshots.get(sessionId)
    const pendingInput = previous?.pendingInput ?? []
    statusSnapshots.set(sessionId, { running, pendingInput, stale: false, checkedAt: Date.now() })
    broadcast({ type: 'status', sessionId, running, pendingInput, stale: false, at: Date.now() })
    void refreshSessionStatus(sessionId)
  })

  ctx.on('session/event', (session, event) => {
    pushNotifier.observeSessionEvent(session, event)
    requestTracker.observe(session, event)
    scheduleStatusRefresh(session.id)
    if (event.type === 'tool/call' && (event.data?.name === ASK_TOOL || event.data?.name === SEND_TOOL || event.data?.name === ACTION_TOOL)) {
      let calls = flowToolCalls.get(session.id)
      if (calls === undefined) {
        calls = new Set()
        flowToolCalls.set(session.id, calls)
      }
      calls.add(String(event.data?.callId ?? ''))
      return
    }
    if (event.type === 'tool/result') {
      const callId = String(event.data?.message?.toolCallId ?? '')
      const calls = flowToolCalls.get(session.id)
      if (calls?.delete(callId) === true) {
        if (calls.size === 0) flowToolCalls.delete(session.id)
        if (watchedSessions.has(session.id)) {
          broadcast({ type: 'session', sessionId: session.id, event: event.type })
        }
        return
      }
    }
    if (!watchedSessions.has(session.id) || !CONVERSATION_EVENTS.has(event.type)) return
    if (event.type === 'user/message' && event.data?.source?.kind !== 'user') return
    if (event.type === 'assistant/message' && contentText(event.data?.message?.content) === '') return
    broadcast({ type: 'session', sessionId: session.id, event: event.type })
  })

  for (const eventName of INBOX_EVENTS) {
    ctx.on(eventName, (payload) => {
        if (eventName === 'agent/inbox/discarded') {
          requestTracker.discard(payload?.agent, payload?.message)
          const rpcId = payload?.message?.source?.kind === 'user' ? payload.message.source.rpcId : undefined
          if (typeof rpcId === 'string' && rpcId.startsWith(CHAT_REQUEST_PREFIX)) {
            pushNotifier.cancelReply(rpcId)
          }
          if (typeof rpcId === 'string' && rpcId.startsWith('session-flows:')) {
          void notifications.remove(rpcId).catch((error) => {
            ctx.logger?.error?.(`session-flows: could not remove a discarded notification: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          })
        }
      }
      const sessionId = payload?.agent?.id
      if (typeof sessionId === 'string' && watchedSessions.has(sessionId)) {
        broadcast({ type: 'inbox', sessionId })
      }
    })
  }

  ctx.effect(() => () => {
    for (const subscriber of [...subscribers]) closeSubscriber(subscriber, true)
  }, 'session-flows: close event streams')

  const statusTimer = setInterval(pollSessionStatuses, 2_500)
  statusTimer.unref?.()
  ctx.effect(() => () => {
    clearInterval(statusTimer)
    for (const timer of statusRefreshTimers.values()) clearTimeout(timer)
    statusRefreshTimers.clear()
    statusRefreshing.clear()
    statusSnapshots.clear()
  }, 'session-flows: stop status polling')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    auth: 'required',
    async handler(req, res) {
      const url = new URL(req.url ?? '/', 'http://localhost')
      if (url.pathname === INSTRUCTIONS_PATH && req.method === 'POST') {
        await handleSaveInstructions(req, res)
        return
      }
      if (url.pathname === FLOWS_PATH && req.method === 'POST') {
        await handleSaveFlow(req, res)
        return
      }
      if (url.pathname === DELETE_FLOW_PATH && req.method === 'POST') {
        await handleDeleteFlow(req, res)
        return
      }
      if (url.pathname === SESSIONS_PATH && req.method === 'POST') {
        await handleCreateSession(req, res)
        return
      }
      if (url.pathname === GENERATE_PATH && req.method === 'POST') {
        await handleGenerateFlow(req, res)
        return
      }
      if (url.pathname === MODELS_PATH && req.method === 'POST') {
        await handleSaveModel(req, res)
        return
      }
      if (url.pathname === EXPLORE_PATH && req.method === 'POST') {
        await handleStartExplore(req, res)
        return
      }
      if (url.pathname === EXPLORE_CANCEL_PATH && req.method === 'POST') {
        await handleCancelExplore(req, res)
        return
      }
      if (url.pathname === EXPLORE_DISCARD_PATH && req.method === 'POST') {
        await handleDiscardSuggestion(req, res)
        return
      }
      if (url.pathname === ACTIONS_DECIDE_PATH && req.method === 'POST') {
        await handleDecideAction(req, res)
        return
      }
      if (url.pathname === PROMPT_PATH && req.method === 'POST') {
        await handleChatPrompt(req, res)
        return
      }
      if (url.pathname === NOTIFICATIONS_READ_PATH && req.method === 'POST') {
        await handleReadNotifications(req, res)
        return
      }
      if (url.pathname === QUEUE_PATH && req.method === 'POST') {
        await handleCancelQueuedMessage(req, res)
        return
      }
      if (url.pathname === PUSH_SUBSCRIBE_PATH && req.method === 'POST') {
        await handlePushSubscribe(req, res)
        return
      }
      if (url.pathname === PUSH_PREFERENCES_PATH && req.method === 'POST') {
        await handlePushPreferences(req, res)
        return
      }
      if (url.pathname === PUSH_PRESENCE_PATH && req.method === 'POST') {
        await handlePushPresence(req, res)
        return
      }
      if (url.pathname === PUSH_TEST_PATH && req.method === 'POST') {
        await handlePushTest(req, res)
        return
      }
      if (url.pathname === REMOTE_ACTIVATE_PATH && req.method === 'POST') {
        await handleRemoteActivate(req, res)
        return
      }
      if (url.pathname === REMOTE_DISABLE_PATH && req.method === 'POST') {
        await handleRemoteDisable(req, res)
        return
      }
      if (req.method !== 'GET') {
        res.setHeader('Allow', POST_PATHS.has(url.pathname) ? 'POST' : 'GET')
        sendJson(res, 405, { error: 'method-not-allowed' })
        return
      }

      if (url.pathname === ROUTE || url.pathname === `${ROUTE}/`) {
        try {
          await directoryReady
          const loaded = await loadFlows(flowsDirectory)
          const flows = await resolveFlowSessions(loaded.flows, {
            workspaceRegistry: ctx.workspaceRegistry,
            sessionQuery: ctx.sessionQuery,
            sessionController: ctx.sessionController,
            agents: ctx.agents,
            includeTitles: false,
            includeState: false,
            signal: AbortSignal.timeout(15_000),
          })
          watchedSessions = collectSessionIds(flows)
          for (const sessionId of [...statusSnapshots.keys()]) {
            if (!watchedSessions.has(sessionId)) statusSnapshots.delete(sessionId)
          }
          await Promise.all([...watchedSessions]
            .filter(sessionId => ctx.agents.get(sessionId) !== undefined)
            .map(sessionId => refreshSessionStatus(sessionId)))
          for (const flow of flows) {
            for (const agent of flow.agents) {
              for (const session of agent.sessions) {
                if (session.available === false) continue
                if (ctx.agents.get(session.session) === undefined) {
                  session.status = 'idle'
                  session.pendingInput = []
                  session.statusStale = false
                  continue
                }
                const snapshot = statusSnapshots.get(session.session)
                if (snapshot === undefined) continue
                session.status = snapshot.running ? 'running' : 'idle'
                session.pendingInput = snapshot.pendingInput ?? []
                session.statusStale = snapshot.stale === true
                session.statusCheckedAt = snapshot.checkedAt
              }
            }
          }
          void Promise.all([promptManager.sync(), toolManager.sync()]).catch((error) => {
            ctx.logger?.error?.(`session-flows: could not synchronize agents after reading flows: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          })
          sendJson(res, 200, {
            directory: flowsDirectory,
            missing: loaded.missing,
            errors: loaded.errors,
            flows,
            catalog: null,
            catalogError: false,
          })
        } catch (error) {
          ctx.logger?.error?.(`session-flows: could not read flows: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          sendJson(res, 500, { error: 'load-failed' })
        }
        return
      }

      if (url.pathname === CATALOG_PATH) {
        try {
          await directoryReady
          const catalog = await listFlowCatalog(ctx)
          sendJson(res, 200, { catalog, catalogError: false })
        } catch (error) {
          ctx.logger?.error?.(`session-flows: could not list the flow catalog: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          sendJson(res, 200, { catalog: null, catalogError: true })
        }
        return
      }

      if (url.pathname === MODELS_PATH) {
        try {
          await directoryReady
          const payload = await modelStore.list()
          sendJson(res, 200, payload)
        } catch (error) {
          ctx.logger?.error?.(`session-flows: could not list the models: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          sendJson(res, 500, { error: 'models-list-failed' })
        }
        return
      }

      if (url.pathname === EXPLORE_PATH) {
        try {
          await directoryReady
          sendJson(res, 200, { suggestions: await exploreStore.list() })
        } catch (error) {
          ctx.logger?.error?.(`session-flows: could not list the exploration suggestions: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          sendJson(res, 500, { error: 'explore-list-failed' })
        }
        return
      }

      if (url.pathname === EXPLORE_JOB_PATH) {
        const jobId = url.searchParams.get('jobId') ?? ''
        const job = exploreJobs.get(jobId)
        if (job === undefined) {
          sendJson(res, 404, { error: 'explore-job-not-found' })
          return
        }
        sendJson(res, 200, {
          jobId: job.id,
          status: job.status,
          stage: job.stage,
          suggestionId: job.suggestionId,
          error: job.error,
        })
        return
      }

      if (url.pathname === ACTIVITY_PATH) {
        try {
          await directoryReady
          const events = await activity.list(url.searchParams.get('flowId') ?? '', 100)
          sendJson(res, 200, { events })
        } catch (error) {
          ctx.logger?.error?.(`session-flows: could not read flow activity: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          sendJson(res, 500, { error: 'activity-failed' })
        }
        return
      }

      if (url.pathname === EVENTS_PATH) {
        openEvents(req, res)
        return
      }

      if (url.pathname === PUSH_STATUS_PATH) {
        await handlePushStatus(url, res)
        return
      }

      if (url.pathname === CONVERSATION_PATH) {
        await handleConversation(ctx, res, url, watchedSessions, flowsDirectory, activeFlow)
        return
      }

      if (url.pathname === NOTIFICATIONS_PATH) {
        await handleNotifications(req, res)
        return
      }

      if (url.pathname === REMOTE_STATUS_PATH) {
        await handleRemoteStatus(res)
        return
      }

      if (url.pathname === PWA_STATUS_PATH) {
        sendJson(res, 200, pwaStatus())
        return
      }

      if (url.pathname === PWA_QR_PATH) {
        try {
          const svg = createPwaQrSvg(url.searchParams.get('url') ?? '')
          res.writeHead(200, {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          })
          res.end(svg)
        } catch (error) {
          sendJson(res, Number.isInteger(error?.status) ? error.status : 400, {
            error: typeof error?.code === 'string' ? error.code : 'pwa-qr-failed',
          })
        }
        return
      }

      sendJson(res, 404, { error: 'not-found' })
    },
  }), 'session-flows: route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PWA_ROUTE,
    auth: 'anonymous',
    handler: servePwa,
  }), 'session-flows: serve the PWA')

  function pwaStatus() {
    const raw = typeof process.env.DSH_WEB_URL === 'string' ? process.env.DSH_WEB_URL.trim() : ''
    let publicUrl = null
    if (raw !== '') {
      try {
        const parsed = new URL(raw)
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') publicUrl = parsed.href
      } catch {
        publicUrl = null
      }
    }
    const profile = typeof process.env.DSH_PROFILE === 'string' ? process.env.DSH_PROFILE : null
    return {
      route: `${PWA_ROUTE}/`,
      profile,
      desktop: profile === 'desktop',
      publicUrl,
      edgeProxy: {
        port: Number(process.env.DSH_SESSION_FLOWS_EDGE_PORT ?? 3098),
        running: edgeProxyServer?.listening === true,
      },
    }
  }

  function remoteAlreadyActive() {
    // DSH_WEB_URL falls back to the listener origin on a local-only host, so
    // it is not evidence of remote readiness. The connection service is the
    // authority on whether a non-loopback trusted host was admitted at boot.
    return ctx.connection?.allowsRemoteAuthorities === true
  }

  async function handleRemoteStatus(res) {
    const base = pwaStatus()
    const activation = await readRemoteActivationState(flowsDirectory)
    const activationActive = isRemoteActivationActive(activation)
    const alreadyRemote = remoteAlreadyActive()
    const tailscale = activationActive || alreadyRemote ? null : await detectTailscale()
    sendJson(res, 200, {
      host: {
        origin: ctx.webServer.getOrigin(),
        publicUrl: base.publicUrl,
        profile: base.profile,
        desktop: base.desktop,
      },
      alreadyRemote,
      canDisableRemote: alreadyRemote && activation?.phase === 'started',
      platform: process.platform,
      canAutoActivate: process.platform === 'win32',
      tailscale,
      activation,
      manual: process.platform === 'win32'
        ? null
        : buildManualRemoteActivation({
          tailscale,
          edgePort: Number(process.env.DSH_SESSION_FLOWS_EDGE_PORT ?? 3098),
        }),
    })
  }

  async function handleRemoteActivate(req, res) {
    if (!requireAction(req, res, ACTIVATE_REMOTE_ACTION)) return
    try {
      if (remoteAlreadyActive()) {
        sendJson(res, 409, { error: 'already-remote' })
        return
      }
      if (process.platform !== 'win32') {
        sendJson(res, 409, { error: 'manual-only' })
        return
      }
      if (pwaStatus().desktop) {
        sendJson(res, 409, { error: 'not-web' })
        return
      }
      let createShortcut = false
      try {
        const payload = await readJsonBody(req, MAX_ACTION_BODY_BYTES)
        createShortcut = payload?.createShortcut === true
      } catch {
        createShortcut = false
      }
      const activation = await readRemoteActivationState(flowsDirectory)
      if (isRemoteActivationActive(activation)) {
        sendJson(res, 409, { error: 'activation-in-progress', activation })
        return
      }
      const tailscale = await detectTailscale()
      if (!tailscale.ready) {
        sendJson(res, 409, { error: 'tailscale-not-ready', tailscale })
        return
      }
      await startRemoteActivation({ flowsDirectory, ctx, logger: ctx.logger, createShortcut })
      sendJson(res, 202, { ok: true })
    } catch (error) {
      ctx.logger?.error?.(`session-flows: could not start remote activation: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      sendJson(res, 500, { error: 'remote-activation-failed' })
    }
  }

  async function handleRemoteDisable(req, res) {
    if (!requireAction(req, res, DISABLE_REMOTE_ACTION)) return
    try {
      if (!remoteAlreadyActive()) {
        sendJson(res, 409, { error: 'not-remote' })
        return
      }
      const activation = await readRemoteActivationState(flowsDirectory)
      if (activation?.phase !== 'started') {
        sendJson(res, 409, { error: 'remote-not-managed' })
        return
      }
      if (remoteShutdownScheduled) {
        sendJson(res, 202, { ok: true })
        return
      }
      remoteShutdownScheduled = true
      sendJson(res, 202, { ok: true })
      setTimeout(() => {
        try {
          ctx.logger?.warn?.('session-flows: remote DSH Web host shutdown requested from the panel')
          process.kill(process.pid, 'SIGTERM')
        } catch (error) {
          remoteShutdownScheduled = false
          ctx.logger?.error?.(
            `session-flows: could not stop the remote DSH Web host: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
          )
        }
      }, 1000)
    } catch (error) {
      remoteShutdownScheduled = false
      ctx.logger?.error?.(
        `session-flows: could not handle remote host shutdown: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
      )
      sendJson(res, 500, { error: 'remote-disable-failed' })
    }
  }

  ctx.effect(() => {
    let server
    let timer
    let closed = false
    const start = () => {
      if (closed) return
      try {
        server = startDshEdgeProxy({ targetOrigin: ctx.webServer.getOrigin(), logger: ctx.logger })
        edgeProxyServer = server
      } catch {
        timer = setTimeout(start, 250)
      }
    }
    start()
    return () => {
      closed = true
      if (timer !== undefined) clearTimeout(timer)
      server?.close()
      if (edgeProxyServer === server) edgeProxyServer = null
    }
  }, 'session-flows: normalize Android PWA navigation')

  async function handleSaveInstructions(req, res) {
    try {
      if (!requireAction(req, res, INSTRUCTIONS_ACTION)) return
      const payload = await readJsonBody(req, MAX_INSTRUCTIONS_BODY_BYTES)
      const run = instructionWrites.then(
        () => saveFlowInstructions(flowsDirectory, payload.flowId, payload.instructions, payload.baseline),
      )
      instructionWrites = run.then(() => undefined, () => undefined)
      const saved = await run
      await promptManager.sync()
      await toolManager.sync()
      broadcast({ type: 'flows' })
      sendJson(res, 200, saved)
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not save instructions: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, {
        error: typeof error?.code === 'string' ? error.code : 'bad-request',
        ...(typeof error?.currentInstructions === 'string'
          ? { currentInstructions: error.currentInstructions }
          : {}),
      })
    }
  }

  async function handleSaveFlow(req, res) {
    if (!requireAction(req, res, SAVE_FLOW_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_FLOW_BODY_BYTES)
      const flowId = typeof payload.flowId === 'string' && payload.flowId.trim() !== ''
        ? payload.flowId.trim()
        : null
      const saved = await saveFlow(flowsDirectory, flowId, {
        name: payload.name,
        instructions: payload.instructions,
        agents: payload.agents,
      })
      await promptManager.sync()
      await toolManager.sync()
      broadcast({ type: 'flows' })
      sendJson(res, 200, { flowId: saved.flowId, flow: saved.flow })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not save flow: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, {
        error: typeof error?.code === 'string' ? error.code : 'flow-save-failed',
        ...(Array.isArray(error?.issues) ? { issues: error.issues } : {}),
      })
    }
  }

  async function handleDeleteFlow(req, res) {
    if (!requireAction(req, res, DELETE_FLOW_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_ACTION_BODY_BYTES)
      const deleted = await deleteFlow(flowsDirectory, payload.flowId)
      await promptManager.sync()
      await toolManager.sync()
      broadcast({ type: 'flows' })
      sendJson(res, 200, { deleted: true, flowId: deleted.flowId })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not delete flow: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, {
        error: typeof error?.code === 'string' ? error.code : 'flow-delete-failed',
      })
    }
  }

  async function handleCreateSession(req, res) {
    if (!requireAction(req, res, CREATE_SESSION_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_SESSION_BODY_BYTES)
      const created = await createFlowSession(ctx, {
        workspaceId: payload.workspaceId,
        agentPreset: payload.agentPreset,
        title: payload.title,
      })
      broadcast({ type: 'flows' })
      sendJson(res, 200, created)
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not create a DSH Session: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'session-create-failed' })
    }
  }

  async function handleGenerateFlow(req, res) {
    if (!requireAction(req, res, GENERATE_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_GENERATE_BODY_BYTES)
      const result = await generateFlowProposal(ctx, {
        objective: payload.objective,
        sessions: payload.sessions,
      })
      sendJson(res, 200, result)
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not generate a flow with AI: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'ai-generation-failed' })
    }
  }

  async function handleSaveModel(req, res) {
    if (!requireAction(req, res, SAVE_MODEL_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_MODEL_BODY_BYTES)
      const saved = await modelStore.save(payload)
      broadcast({ type: 'models' })
      sendJson(res, 200, { model: saved })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not save the model: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'model-save-failed' })
    }
  }

  async function handleStartExplore(req, res) {
    if (!requireAction(req, res, EXPLORE_ACTION)) return
    try {
      await directoryReady
      const job = startExploreJob()
      sendJson(res, 200, { jobId: job.id, status: job.status, stage: job.stage })
    } catch (error) {
      ctx.logger?.error?.(`session-flows: could not start the exploration: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      sendJson(res, 500, { error: 'explore-start-failed' })
    }
  }

  async function handleCancelExplore(req, res) {
    if (!requireAction(req, res, CANCEL_EXPLORE_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_EXPLORE_BODY_BYTES)
      const jobId = typeof payload.jobId === 'string' ? payload.jobId.trim() : ''
      const job = exploreJobs.get(jobId)
      if (job === undefined) {
        sendJson(res, 404, { error: 'explore-job-not-found' })
        return
      }
      if (job.status === 'running') {
        job.status = 'cancelled'
        job.finishedAt = Date.now()
        job.controller.abort()
        sendJson(res, 200, { cancelled: true, jobId, status: job.status })
      } else {
        sendJson(res, 200, { cancelled: false, jobId, status: job.status })
      }
    } catch (error) {
      sendJson(res, Number.isInteger(error?.status) ? error.status : 400, {
        error: typeof error?.code === 'string' ? error.code : 'explore-cancel-failed',
      })
    }
  }

  async function handleDiscardSuggestion(req, res) {
    if (!requireAction(req, res, DISCARD_SUGGESTION_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_EXPLORE_BODY_BYTES)
      const discarded = await exploreStore.discard(payload.suggestionId)
      broadcast({ type: 'explore' })
      sendJson(res, 200, discarded)
    } catch (error) {
      sendJson(res, Number.isInteger(error?.status) ? error.status : 400, {
        error: typeof error?.code === 'string' ? error.code : 'suggestion-discard-failed',
      })
    }
  }

  function startExploreJob() {
    const jobId = `explore-${randomUUID()}`
    const controller = new AbortController()
    const timeoutSignal = AbortSignal.timeout(180_000)
    const job = {
      id: jobId,
      status: 'running',
      stage: 'reading',
      createdAt: Date.now(),
      finishedAt: null,
      suggestionId: null,
      error: null,
      controller,
    }
    exploreJobs.set(jobId, job)
    const signal = AbortSignal.any([controller.signal, timeoutSignal])
    void (async () => {
      try {
        const suggestion = await generateExploreSuggestion(ctx, {
          signal,
          onStage: (stage) => {
            if (job.status === 'running') job.stage = stage
          },
        })
        if (job.status !== 'running') return
        const saved = await exploreStore.add(suggestion)
        job.suggestionId = saved.id
        job.status = 'done'
        job.finishedAt = Date.now()
        broadcast({ type: 'explore' })
      } catch (error) {
        if (job.status !== 'running') return
        if (controller.signal.aborted) {
          job.status = 'cancelled'
          job.error = null
        } else if (timeoutSignal.aborted) {
          job.status = 'error'
          job.error = 'explore-timeout'
        } else {
          const code = typeof error?.code === 'string' ? error.code : 'ai-generation-failed'
          job.status = 'error'
          job.error = code
          if (code === 'ai-unavailable' || code === 'ai-generation-failed' || code === 'explore-scan-failed' || code === 'explore-store-failed') {
            ctx.logger?.error?.(`session-flows: exploration failed (${code}): ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
          }
        }
        job.finishedAt = Date.now()
      } finally {
        const cleanup = setTimeout(() => {
          exploreJobs.delete(jobId)
        }, 10 * 60_000)
        cleanup.unref?.()
      }
    })()
    return job
  }

  async function handleDecideAction(req, res) {
    if (!requireAction(req, res, DECIDE_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_ACTION_BODY_BYTES)
      const actionId = typeof payload.actionId === 'string' ? payload.actionId.trim() : ''
      const decision = payload.decision === 'allow' || payload.decision === true
        ? 'allow'
        : payload.decision === 'deny' || payload.decision === false
          ? 'deny'
          : ''
      if (actionId === '' || decision === '') throw requestError(400, 'bad-request')
      const decided = actionApprovals.decide(actionId, decision === 'allow')
      if (!decided) throw requestError(404, 'action-not-found')
      sendJson(res, 200, { decided: true, allowed: decision === 'allow' })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'action-decision-failed' })
    }
  }

  function requireAction(req, res, action) {
    if (req.headers?.['x-session-flows-action'] === action) return true
    sendJson(res, 403, { error: 'forbidden' })
    return false
  }

  async function handleChatPrompt(req, res) {
    if (!requireAction(req, res, CHAT_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_CHAT_BODY_BYTES)
      const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId.trim() : ''
      const text = typeof payload.text === 'string' ? payload.text.trim() : ''
      const requestId = typeof payload.requestId === 'string' ? payload.requestId.trim() : ''
      const flowId = typeof payload.flowId === 'string' ? payload.flowId.trim() : ''
      if (sessionId === '') throw requestError(400, 'bad-request')
      if (requestId === '' || !requestId.startsWith(CHAT_REQUEST_PREFIX) || requestId.length > 200) {
        throw requestError(400, 'request-id-invalid')
      }
      if (text === '') throw requestError(400, 'message-empty')
      if (text.length > MAX_MESSAGE_LENGTH) throw requestError(413, 'message-too-long')
      if (!watchedSessions.has(sessionId)) throw requestError(404, 'session-not-found')
      let replyContext = null
      if (flowId !== '') {
        const loaded = await loadFlows(flowsDirectory)
        const memberships = collectFlowMemberships(loaded, ctx.workspaceRegistry).get(sessionId) ?? []
        const membership = memberships.find(entry => entry.flow.id === flowId)
        if (membership === undefined) {
          throw requestError(400, 'flow-session-not-found')
        }
        activeFlow.set(sessionId, flowId)
        replyContext = {
          requestId,
          sessionId,
          flowId,
          flowName: membership.flow.name,
          agentName: membership.agent.name,
        }
      }

      if (replyContext !== null) pushNotifier.expectReply(replyContext)
      try {
        await ctx.sessionController.prompt({
          requestId,
          sessionId,
          mode: 'queue',
          content: [{ type: 'text', text }],
        }, AbortSignal.timeout(20_000))
      } catch (error) {
        if (replyContext !== null) pushNotifier.cancelReply(requestId)
        throw error
      }
      sendJson(res, 200, { accepted: true, requestId })
    } catch (error) {
      const failure = sendFailure(error)
      if (failure.status >= 500) {
        ctx.logger?.error?.(`session-flows: could not send chat message: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, failure.status, { error: failure.code })
    }
  }

  async function handleNotifications(req, res) {
    try {
      await requestTracker.ready
      const unread = await notifications.list()
      sendJson(res, 200, {
        unread,
        pending: requestTracker.pending(),
        actions: actionApprovals.list(),
      })
    } catch (error) {
      ctx.logger?.error?.(`session-flows: could not read notifications: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      sendJson(res, 500, { error: 'notifications-failed' })
    }
  }

  async function handleReadNotifications(req, res) {
    if (!requireAction(req, res, READ_NOTIFICATIONS_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_NOTIFICATIONS_BODY_BYTES)
      const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId.trim() : ''
      if (sessionId === '') throw requestError(400, 'bad-request')
      const read = await notifications.markSessionRead(sessionId)
      sendJson(res, 200, { read })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 500
      if (status >= 500) {
        ctx.logger?.error?.(`session-flows: could not mark notifications read: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'read-failed' })
    }
  }

  async function handlePushStatus(url, res) {
    try {
      const clientId = url.searchParams.get('clientId') ?? ''
      if (clientId === '') throw requestError(400, 'bad-request')
      sendJson(res, 200, await pushNotifier.status(clientId))
    } catch (error) {
      const failure = pushFailure(error)
      if (failure.status >= 500) {
        ctx.logger?.error?.(`session-flows: could not read push status: ${error instanceof Error ? error.message : String(error)}`)
      }
      sendJson(res, failure.status, { error: failure.code })
    }
  }

  async function handlePushSubscribe(req, res) {
    if (!requireAction(req, res, SUBSCRIBE_PUSH_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_PUSH_SUBSCRIBE_BODY_BYTES)
      const clientId = typeof payload.clientId === 'string' ? payload.clientId.trim() : ''
      const device = await pushNotifier.subscribe(clientId, payload.subscription)
      sendJson(res, 200, { device })
    } catch (error) {
      const failure = pushFailure(error)
      if (failure.status >= 500) {
        ctx.logger?.error?.(`session-flows: could not save a push subscription: ${error instanceof Error ? error.message : String(error)}`)
      }
      sendJson(res, failure.status, { error: failure.code })
    }
  }

  async function handlePushPreferences(req, res) {
    if (!requireAction(req, res, SAVE_PUSH_PREFERENCES_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_PUSH_PREFERENCES_BODY_BYTES)
      const clientId = typeof payload.clientId === 'string' ? payload.clientId.trim() : ''
      const patch = {
        ...(payload.enabled === undefined ? {} : { enabled: payload.enabled }),
        ...(payload.categories === undefined ? {} : { categories: payload.categories }),
        ...(payload.mutedFlowIds === undefined ? {} : { mutedFlowIds: payload.mutedFlowIds }),
      }
      const device = await pushNotifier.updatePreferences(clientId, patch)
      sendJson(res, 200, { device })
    } catch (error) {
      const failure = pushFailure(error)
      if (failure.status >= 500) {
        ctx.logger?.error?.(`session-flows: could not save push preferences: ${error instanceof Error ? error.message : String(error)}`)
      }
      sendJson(res, failure.status, { error: failure.code })
    }
  }

  async function handlePushPresence(req, res) {
    if (!requireAction(req, res, PUSH_PRESENCE_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_PUSH_PRESENCE_BODY_BYTES)
      const clientId = typeof payload.clientId === 'string' ? payload.clientId.trim() : ''
      if (clientId === '' || typeof payload.visible !== 'boolean') throw requestError(400, 'bad-request')
      const entry = pushNotifier.updatePresence(clientId, {
        visible: payload.visible,
        view: payload.view,
        flowId: payload.flowId,
        sessionId: payload.sessionId,
      })
      if (entry === null) throw requestError(400, 'bad-request')
      sendJson(res, 200, { ok: true })
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      sendJson(res, status, { error: typeof error?.code === 'string' ? error.code : 'bad-request' })
    }
  }

  async function handlePushTest(req, res) {
    if (!requireAction(req, res, TEST_PUSH_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_PUSH_TEST_BODY_BYTES)
      const clientId = typeof payload.clientId === 'string' ? payload.clientId.trim() : ''
      await pushNotifier.sendTest(clientId)
      sendJson(res, 200, { sent: true })
    } catch (error) {
      const failure = pushFailure(error)
      if (failure.status >= 500 || failure.code === 'push-test-failed') {
        ctx.logger?.warn?.('session-flows: could not send a push test')
      }
      sendJson(res, failure.status, { error: failure.code === 'push-failed' ? 'push-test-failed' : failure.code })
    }
  }

  async function describePushSession(sessionId) {
    let memberships = []
    try {
      await directoryReady
      const loaded = await loadFlows(flowsDirectory)
      memberships = collectFlowMemberships(loaded, ctx.workspaceRegistry).get(sessionId) ?? []
    } catch (error) {
      ctx.logger?.warn?.(`session-flows: could not resolve a session for push: ${error instanceof Error ? error.message : String(error)}`)
    }
    const preferred = memberships.find(membership => membership.flow.id === activeFlow.get(sessionId))
      ?? memberships[0]
    if (preferred !== undefined) {
      return {
        flowId: preferred.flow.id,
        flowIds: [...new Set(memberships.map(membership => membership.flow.id))],
        flowName: preferred.flow.name,
        agentName: preferred.agent.name,
      }
    }
    let title = null
    try {
      const results = await ctx.sessionQuery.readTitleSnapshots([sessionId], AbortSignal.timeout(5_000))
      const result = Array.isArray(results)
        ? results.find(entry => entry?.sessionId === sessionId)
        : undefined
      if (result?.status === 'fulfilled') {
        const value = result.value?.title?.title
        if (typeof value === 'string' && value.trim() !== '') title = value.trim()
      }
    } catch {
      // A title is optional; the generic label remains useful.
    }
    return { flowId: null, flowIds: [], flowName: null, agentName: title ?? 'Sessão do DSH' }
  }

  async function handleCancelQueuedMessage(req, res) {
    if (!requireAction(req, res, CANCEL_ACTION)) return
    try {
      const payload = await readJsonBody(req, MAX_CANCEL_BODY_BYTES)
      const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId.trim() : ''
      const itemId = typeof payload.itemId === 'string' ? payload.itemId.trim() : ''
      if (sessionId === '' || itemId === '') throw requestError(400, 'bad-request')
      if (!watchedSessions.has(sessionId)) throw requestError(404, 'session-not-found')

      const agent = ctx.agents.get(sessionId)
      if (agent === undefined) throw requestError(404, 'queue-item-not-found')
      const queued = agent.inbox.nextTurn.find(message => message.id === itemId)
      if (queued === undefined) throw requestError(404, 'queue-item-not-found')
      if (!isManagedFlowMessage(queued)) throw requestError(403, 'not-managed')

      await ctx.sessionController.updateQueue({
        sessionId,
        itemId,
        action: { kind: 'remove' },
      })
      sendJson(res, 200, { accepted: true })
    } catch (error) {
      const failure = queueFailure(error)
      if (failure.status >= 500) {
        ctx.logger?.error?.(`session-flows: could not cancel queued message: ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
      }
      sendJson(res, failure.status, { error: failure.code })
    }
  }
}

async function handleConversation(ctx, res, url, watchedSessions, flowsDirectory, activeFlow) {
  const sessionId = url.searchParams.get('sessionId')?.trim() ?? ''
  if (sessionId === '') {
    sendJson(res, 400, { error: 'bad-request' })
    return
  }
  if (!watchedSessions.has(sessionId)) {
    sendJson(res, 404, { error: 'session-not-found' })
    return
  }

  try {
    const loaded = await loadFlows(flowsDirectory)
    const memberships = collectFlowMemberships(loaded, ctx.workspaceRegistry).get(sessionId) ?? []
    const requestedFlowId = url.searchParams.get('flowId')?.trim() ?? ''
    const activeId = requestedFlowId !== '' ? requestedFlowId : activeFlow?.get(sessionId)
    const source = memberships.find(membership => membership.flow.id === activeId) ?? memberships[0]
    const conversation = await readConversation(ctx.sessionController, sessionId, {
      signal: AbortSignal.timeout(15_000),
      maxMessages: 80,
      source,
    })
    sendJson(res, 200, {
      sessionId,
      ...conversation,
      queue: queueEntries(ctx.agents.get(sessionId)),
    })
  } catch (error) {
    ctx.logger?.error?.(`session-flows: could not read conversation "${sessionId}": ${error instanceof Error ? error.stack ?? error.message : String(error)}`)
    sendJson(res, 500, { error: 'conversation-failed' })
  }
}

function collectSessionIds(flows) {
  const ids = new Set()
  for (const flow of flows) {
    for (const agent of flow.agents) {
      for (const session of agent.sessions) ids.add(session.session)
    }
  }
  return ids
}

async function servePwa(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...PWA_SECURITY_HEADERS, Allow: 'GET, HEAD' })
    res.end()
    return
  }

  const url = new URL(req.url ?? '/', 'http://localhost')
  if (url.pathname === PWA_ROUTE) {
    res.writeHead(308, { ...PWA_SECURITY_HEADERS, Location: `${PWA_ROUTE}/` })
    res.end()
    return
  }
  if (!url.pathname.startsWith(`${PWA_ROUTE}/`)) {
    pwaNotFound(res)
    return
  }

  let relative
  try {
    relative = decodeURIComponent(url.pathname.slice(PWA_ROUTE.length))
  } catch {
    pwaNotFound(res)
    return
  }
  if (relative === '' || relative === '/') relative = '/index.html'
  if (relative.endsWith('/')) relative += 'index.html'

  const target = path.resolve(PWA_DIRECTORY, `.${relative}`)
  if (target !== PWA_DIRECTORY && !target.startsWith(PWA_DIRECTORY + path.sep)) {
    pwaNotFound(res)
    return
  }

  let data
  try {
    data = await readFile(target)
  } catch (error) {
    if (error?.code === 'ENOENT' && path.extname(relative) === '') {
      try {
        data = await readFile(path.join(PWA_DIRECTORY, 'index.html'))
      } catch {
        pwaNotFound(res)
        return
      }
    } else {
      pwaNotFound(res)
      return
    }
  }

  const contentType = PWA_CONTENT_TYPES.get(path.extname(relative).toLowerCase()) ?? 'application/octet-stream'
  res.writeHead(200, {
    ...PWA_SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': 'no-cache',
  })
  if (req.method === 'HEAD') res.end()
  else res.end(data)
}

function pwaNotFound(res) {
  res.writeHead(404, { ...PWA_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Not found')
}

function sendFailure(error) {
  if (Number.isInteger(error?.status) && typeof error?.code === 'string') {
    return { status: error.status, code: error.code }
  }
  if (error?.code === 'session/not-found') {
    return { status: 404, code: 'target-session-not-found' }
  }
  if (error?.code === 'session/model-unavailable') {
    return { status: 409, code: 'model-unavailable' }
  }
  if (error?.code === 'session/agent-busy') {
    return { status: 409, code: 'agent-busy' }
  }
  if (error?.code === 'gateway/bad-request' || error?.code === 'session/attachment-invalid') {
    return { status: 400, code: 'message-invalid' }
  }
  return { status: 500, code: 'send-failed' }
}

function queueFailure(error) {
  if (Number.isInteger(error?.status) && typeof error?.code === 'string') {
    return { status: error.status, code: error.code }
  }
  if (error?.code === 'session/queue-item-not-found') {
    return { status: 404, code: 'queue-item-not-found' }
  }
  if (error?.code === 'session/not-found') {
    return { status: 404, code: 'session-not-found' }
  }
  return { status: 500, code: 'cancel-failed' }
}

function pushFailure(error) {
  if (Number.isInteger(error?.status) && typeof error?.code === 'string') {
    return { status: error.status, code: error.code }
  }
  if (
    error?.code === 'push-client-invalid'
    || error?.code === 'push-subscription-invalid'
    || error?.code === 'push-preferences-invalid'
    || error?.code === 'bad-request'
  ) {
    return { status: 400, code: error.code }
  }
  if (error?.code === 'push-not-enabled' || error?.code === 'push-notifier-disposed') {
    return { status: 409, code: error.code }
  }
  if (error?.code === 'push-test-failed') {
    return { status: 500, code: 'push-test-failed' }
  }
  return { status: 500, code: 'push-failed' }
}

function sendJson(res, status, value) {
  res.statusCode = status
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(value))
}

async function readJsonBody(req, maxBytes) {
  const declared = Number(req.headers?.['content-length'])
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw requestError(413, 'request-too-large')
  }

  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > maxBytes) throw requestError(413, 'request-too-large')
    chunks.push(buffer)
  }

  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw requestError(400, 'invalid-json')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw requestError(400, 'body-not-object')
  }
  return parsed
}

function requestError(status, code) {
  const error = new Error(code)
  error.status = status
  error.code = code
  return error
}
