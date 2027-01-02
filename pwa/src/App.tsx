import { useEffect, useMemo, useRef, useState } from 'react'
import {
  cancelQueuedMessage,
  decideAction,
  fetchActivity,
  fetchConversation,
  fetchFlows,
  fetchNotifications,
  isAuthError,
  markSessionRead,
  reportPushPresence,
  sendChatMessage,
} from './api'
import {
  groupAgentStates,
  latestActivityByAgent,
  navApprovalCount,
  nativeApprovalGroups,
  unreadByAgent,
  unreadBySession,
} from './format'
import { PairingScreen } from './PairingScreen'
import { ApprovalsScreen } from './components/ApprovalsScreen'
import { BottomNav } from './components/BottomNav'
import { ConversationScreen } from './components/ConversationScreen'
import { ConversationsScreen } from './components/ConversationsScreen'
import { FlowDrawer } from './components/FlowDrawer'
import { GroupScreen } from './components/GroupScreen'
import { SettingsSheet } from './components/Sheets'
import { PushSettingsScreen } from './components/PushSettingsScreen'
import { ExploreScreen } from './explore/ExploreScreen'
import { FlowManagement } from './management/FlowManagement'
import type { FlowManagementStart } from './management/FlowManagement'
import type {
  ActivityEvent,
  AuthStatus,
  BeforeInstallPromptEvent,
  ConversationPayload,
  Flow,
  NotificationsPayload,
  SheetState,
  Tab,
} from './types'
import { usePush } from './usePush'
import {
  clearPushQuery,
  readPushTargetFromLocation,
  targetFromServiceWorkerData,
  type PushOpenTarget,
} from './push-targets'

const SELECTED_FLOW_KEY = 'session-flows-pwa:flow'

const EMPTY_NOTIFICATIONS: NotificationsPayload = { unread: [], pending: [], actions: [] }

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error))
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
}

async function pickInitialFlow(flows: Flow[]): Promise<string | null> {
  if (flows.length === 0) return null
  const stored = window.localStorage.getItem(SELECTED_FLOW_KEY)
  if (stored !== null && flows.some(flow => flow.id === stored)) return stored
  const candidates = await Promise.all(flows.map(async (flow) => {
    try {
      const payload = await fetchActivity(flow.id)
      return { id: flow.id, latest: payload.events.reduce((latest, event) => Math.max(latest, event.createdAt), 0) }
    } catch {
      return { id: flow.id, latest: 0 }
    }
  }))
  candidates.sort((left, right) => right.latest - left.latest)
  return candidates[0]?.latest > 0 ? candidates[0].id : flows[0].id
}

function BootScreen({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return (
    <div className="boot-screen">
      <img className="boot-icon" src="/session-flows-app/icons/icon-192.png" width="56" height="56" alt="" />
      <h1>Session flows</h1>
      {offline ? (
        <>
          <p>Não foi possível falar com o DSH. Verifique o Tailscale e o host Web.</p>
          <button type="button" className="button-primary" onClick={onRetry}>Tentar novamente</button>
          <a className="pairing-link" href="/">Abrir o DSH Web ↗</a>
        </>
      ) : (
        <p className="muted">Carregando…</p>
      )}
    </div>
  )
}

export default function App() {
  const [auth, setAuth] = useState<AuthStatus>('checking')
  const [authRetry, setAuthRetry] = useState(0)
  const [flows, setFlows] = useState<Flow[] | null>(null)
  const [selectedFlowId, setSelectedFlowId] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<NotificationsPayload>(EMPTY_NOTIFICATIONS)
  const [notificationsError, setNotificationsError] = useState<Error | null>(null)
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const [activityLoading, setActivityLoading] = useState(false)
  const [activityError, setActivityError] = useState<Error | null>(null)
  const [tab, setTab] = useState<Tab>('conversations')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetState>(null)
  const [management, setManagement] = useState<FlowManagementStart | null>(null)
  const [exploreNested, setExploreNested] = useState(false)
  const [activeAgentName, setActiveAgentName] = useState<string | null>(null)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [conversationData, setConversationData] = useState<ConversationPayload | null>(null)
  const [conversationLoading, setConversationLoading] = useState(false)
  const [conversationError, setConversationError] = useState<Error | null>(null)
  const [decidingId, setDecidingId] = useState<string | null>(null)
  const [decisionError, setDecisionError] = useState('')
  const [live, setLive] = useState<'connected' | 'connecting' | 'reconnecting'>('connecting')
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)
  const push = usePush(auth)
  const [pushSettingsOpen, setPushSettingsOpen] = useState(false)
  const [pushSettingsReturnToSettings, setPushSettingsReturnToSettings] = useState(false)
  const [pendingPushTarget, setPendingPushTarget] = useState<PushOpenTarget | null>(() => readPushTargetFromLocation())

  const previousTabRef = useRef<Tab>('conversations')
  const selectedFlowIdRef = useRef<string | null>(null)
  const activeSessionIdRef = useRef<string | null>(null)
  selectedFlowIdRef.current = selectedFlowId
  activeSessionIdRef.current = activeSessionId

  const selectedFlow = flows?.find(flow => flow.id === selectedFlowId) ?? null
  const activeAgent = selectedFlow?.agents.find(agent => agent.name === activeAgentName) ?? null
  const mutedFlowIds = push.device?.mutedFlowIds ?? []
  const selectedFlowMuted = selectedFlowId !== null && mutedFlowIds.includes(selectedFlowId)
  const pushPresenceView = pushSettingsOpen
    ? 'notifications'
    : management !== null
      ? 'management'
      : activeAgentName !== null && activeSessionId !== null
        ? 'conversation'
        : sheet !== null
          ? 'settings'
          : drawerOpen
            ? 'drawer'
            : tab
  const pushPresenceSessionId = pushPresenceView === 'conversation' ? activeSessionId : null

  const states = useMemo(
    () => selectedFlow === null ? new Map() : groupAgentStates(selectedFlow, notifications),
    [selectedFlow, notifications],
  )
  const unreadSessions = useMemo(() => unreadBySession(notifications), [notifications])
  const unreadAgents = useMemo(
    () => selectedFlow === null ? new Map() : unreadByAgent(selectedFlow, notifications),
    [selectedFlow, notifications],
  )
  const latestByAgent = useMemo(
    () => selectedFlow === null ? new Map() : latestActivityByAgent(selectedFlow.agents, activity),
    [selectedFlow, activity],
  )
  const nativeGroups = useMemo(() => nativeApprovalGroups(selectedFlow), [selectedFlow])
  const approvalCount = selectedFlow === null ? 0 : navApprovalCount(selectedFlow, notifications)

  const bannerSession = activeAgent !== null && activeSessionId !== null
    ? activeAgent.sessions.find(session => (
      session.session !== activeSessionId && (unreadSessions.get(session.session) ?? 0) > 0
    ))
    : undefined

  function handleAuthFailure() {
    setAuth('unauthenticated')
    setFlows(null)
    setNotifications(EMPTY_NOTIFICATIONS)
    setNotificationsError(null)
    setActivity([])
    setActivityError(null)
    setActiveAgentName(null)
    setActiveSessionId(null)
    setConversationData(null)
    setConversationError(null)
    setDrawerOpen(false)
    setSheet(null)
    setManagement(null)
    setExploreNested(false)
    setPushSettingsOpen(false)
    setPushSettingsReturnToSettings(false)
    setPendingPushTarget(null)
  }

  function openManagement(start: FlowManagementStart) {
    setDrawerOpen(false)
    setSheet(null)
    setPushSettingsOpen(false)
    setPushSettingsReturnToSettings(false)
    setManagement(start)
  }

  function openNewContactFromMain() {
    openManagement(selectedFlowId === null
      ? { kind: 'list' }
      : { kind: 'new-contact', flowId: selectedFlowId })
  }

  async function openFlowFromManagement(flowId: string) {
    setManagement(null)
    setDrawerOpen(false)
    try {
      const payload = await fetchFlows()
      setFlows(payload.flows)
      if (payload.flows.some(flow => flow.id === flowId)) {
        window.localStorage.setItem(SELECTED_FLOW_KEY, flowId)
        setSelectedFlowId(flowId)
        return
      }
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
    }
    if (flows?.some(flow => flow.id === flowId)) {
      window.localStorage.setItem(SELECTED_FLOW_KEY, flowId)
      setSelectedFlowId(flowId)
    }
  }

  async function refreshFlows() {
    try {
      const payload = await fetchFlows()
      setFlows(payload.flows)
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
    }
  }

  async function refreshNotifications() {
    try {
      const payload = await fetchNotifications()
      setNotifications(payload)
      setNotificationsError(null)
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
      setNotificationsError(toError(error))
    }
  }

  async function refreshActivity(flowId: string | null = selectedFlowIdRef.current) {
    if (flowId === null) {
      setActivity([])
      return
    }
    try {
      const payload = await fetchActivity(flowId)
      if (selectedFlowIdRef.current !== flowId) return
      setActivity(payload.events)
      setActivityError(null)
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
      if (selectedFlowIdRef.current === flowId) setActivityError(toError(error))
    }
  }

  async function refreshConversation(markRead = false) {
    const sessionId = activeSessionIdRef.current
    const flowId = selectedFlowIdRef.current
    if (sessionId === null || flowId === null) return
    try {
      const payload = await fetchConversation(sessionId, flowId)
      if (activeSessionIdRef.current !== sessionId || selectedFlowIdRef.current !== flowId) return
      setConversationData(payload)
      setConversationError(null)
      setConversationLoading(false)
      if (markRead) {
        setNotifications(previous => ({
          ...previous,
          unread: previous.unread.filter(notification => notification.sessionId !== sessionId),
        }))
        void markSessionRead(sessionId).catch((error) => {
          if (isAuthError(error)) handleAuthFailure()
          else void refreshNotifications()
        })
      }
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
      if (activeSessionIdRef.current === sessionId) {
        setConversationError(toError(error))
        setConversationLoading(false)
      }
    }
  }

  const actionsRef = useRef({ refreshFlows, refreshNotifications, refreshActivity, refreshConversation })
  actionsRef.current = { refreshFlows, refreshNotifications, refreshActivity, refreshConversation }

  useEffect(() => {
    let alive = true
    setAuth('checking')
    fetchFlows().then((payload) => {
      if (!alive) return
      setFlows(payload.flows)
      setAuth('authenticated')
    }).catch((error) => {
      if (!alive) return
      if (isAuthError(error)) {
        setAuth('unauthenticated')
        return
      }
      setAuth('offline')
    })
    return () => { alive = false }
  }, [authRetry])

  useEffect(() => {
    if (auth !== 'authenticated' || flows === null) return
    if (selectedFlowId !== null && flows.some(flow => flow.id === selectedFlowId)) return
    if (flows.length === 0) {
      setSelectedFlowId(null)
      return
    }
    let alive = true
    void pickInitialFlow(flows).then((id) => {
      if (alive && id !== null) setSelectedFlowId(id)
    })
    return () => { alive = false }
  }, [auth, flows, selectedFlowId])

  useEffect(() => {
    if (auth !== 'authenticated') return
    void refreshNotifications()
  }, [auth])

  useEffect(() => {
    if (auth !== 'authenticated' || selectedFlowId === null) {
      setActivity([])
      return
    }
    let alive = true
    setActivityLoading(true)
    setActivityError(null)
    fetchActivity(selectedFlowId).then((payload) => {
      if (!alive) return
      setActivity(payload.events)
      setActivityLoading(false)
    }).catch((error) => {
      if (!alive) return
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
      setActivityError(toError(error))
      setActivityLoading(false)
    })
    return () => { alive = false }
  }, [auth, selectedFlowId])

  useEffect(() => {
    if (auth !== 'authenticated' || activeSessionId === null || selectedFlowId === null) return
    setConversationLoading(true)
    setConversationError(null)
    setConversationData(null)
    void refreshConversation(true)
  }, [auth, activeSessionId, selectedFlowId])

  useEffect(() => {
    if (auth !== 'authenticated') return
    const source = new EventSource('/api/session-flows/events', { withCredentials: true })
    setLive('connecting')
    source.onopen = () => setLive('connected')
    source.onerror = () => setLive('reconnecting')
    source.onmessage = (event) => {
      let payload: Record<string, unknown>
      try {
        payload = JSON.parse(event.data) as Record<string, unknown>
      } catch {
        return
      }
      if (payload === null || typeof payload !== 'object') return
      if (payload.type === 'flows') {
        void actionsRef.current.refreshFlows()
        return
      }
      if (payload.type === 'notifications') {
        void actionsRef.current.refreshNotifications()
        return
      }
      if (payload.type === 'activity') {
        void actionsRef.current.refreshActivity()
        return
      }
      if (payload.type === 'status' && typeof payload.sessionId === 'string') {
        const sessionId = payload.sessionId
        const pendingInput = Array.isArray(payload.pendingInput)
          ? payload.pendingInput.filter((entry): entry is string => typeof entry === 'string')
          : []
        setFlows(previous => previous === null ? previous : previous.map(flow => ({
          ...flow,
          agents: flow.agents.map(agent => ({
            ...agent,
            sessions: agent.sessions.map(session => session.session === sessionId ? {
              ...session,
              status: payload.running === true ? 'running' : 'idle',
              pendingInput,
              statusStale: payload.stale === true,
              statusCheckedAt: typeof payload.at === 'number' ? payload.at : session.statusCheckedAt,
            } : session),
          })),
        })))
        return
      }
      if (typeof payload.sessionId !== 'string') return
      if (payload.type === 'session' || payload.type === 'inbox') {
        void actionsRef.current.refreshNotifications()
        if (activeSessionIdRef.current === payload.sessionId) void actionsRef.current.refreshConversation()
      }
    }
    return () => {
      source.close()
    }
  }, [auth])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      const prompt = event as BeforeInstallPromptEvent
      prompt.preventDefault()
      setInstallPrompt(prompt)
    }
    const onInstalled = () => {
      setInstallPrompt(null)
      setInstalled(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function closeConversationNow() {
    setActiveAgentName(null)
    setActiveSessionId(null)
    setConversationData(null)
    setConversationError(null)
    setConversationLoading(false)
    setTab(previousTabRef.current)
  }

  useEffect(() => {
    if (activeAgentName === null) return
    const onPop = () => closeConversationNow()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [activeAgentName])

  useEffect(() => {
    if (activeAgentName === null || selectedFlow === null) return
    if (!selectedFlow.agents.some(agent => agent.name === activeAgentName)) closeConversationNow()
  }, [selectedFlow, activeAgentName])

  useEffect(() => {
    clearPushQuery()
  }, [])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const target = targetFromServiceWorkerData(event.data)
      if (target === null) return
      setPendingPushTarget(target)
      clearPushQuery()
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (pendingPushTarget === null || auth !== 'authenticated' || flows === null) return
    const target = pendingPushTarget
    setPendingPushTarget(null)
    applyPushTarget(target)
  }, [pendingPushTarget, auth, flows])

  useEffect(() => {
    if (auth !== 'authenticated' || push.status !== 'active') return
    let stopped = false
    const send = (visible: boolean) => {
      if (stopped) return
      void reportPushPresence(push.clientId, {
        visible,
        view: pushPresenceView,
        flowId: selectedFlowId,
        sessionId: pushPresenceSessionId,
      }).catch(() => {})
    }
    const onVisibility = () => send(document.visibilityState === 'visible')
    const onPageHide = () => send(false)
    const onPageShow = () => send(true)
    send(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') send(true)
    }, 10_000)
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [auth, push.clientId, push.status, pushPresenceView, pushPresenceSessionId, selectedFlowId])

  function openAgent(agentName: string, fromTab: Tab) {
    const flow = selectedFlow
    if (flow === null) return
    const agent = flow.agents.find(entry => entry.name === agentName)
    if (agent === undefined) return
    const session = agent.sessions.find(entry => entry.available !== false) ?? agent.sessions[0]
    if (session === undefined) return
    previousTabRef.current = fromTab
    setTab(fromTab)
    setActiveAgentName(agentName)
    setActiveSessionId(session.session)
    setConversationData(null)
    setConversationError(null)
    setConversationLoading(true)
    window.history.pushState({ ...window.history.state, sessionFlowsConversation: true }, '')
  }

  function closeConversation() {
    if (window.history.state?.sessionFlowsConversation === true) window.history.back()
    else closeConversationNow()
  }

  function setSheetAndCloseDrawer(next: SheetState) {
    setDrawerOpen(false)
    setSheet(next)
  }

  function closePushSettings() {
    setPushSettingsOpen(false)
    if (pushSettingsReturnToSettings) {
      setSheet({ type: 'settings' })
      setPushSettingsReturnToSettings(false)
    }
  }

  function openPushSettingsFromSettings() {
    setSheet(null)
    setPushSettingsReturnToSettings(true)
    setPushSettingsOpen(true)
    void push.refresh()
  }

  function openPushSettingsFromDrawer() {
    setDrawerOpen(false)
    setPushSettingsReturnToSettings(false)
    setPushSettingsOpen(true)
    void push.refresh()
  }

  function findPushConversationTarget(target: PushOpenTarget) {
    const list = flows ?? []
    const ordered = target.flowId
      ? [...list.filter(flow => flow.id === target.flowId), ...list.filter(flow => flow.id !== target.flowId)]
      : list
    if (target.sessionId) {
      for (const flow of ordered) {
        for (const agent of flow.agents) {
          const session = agent.sessions.find(entry => entry.session === target.sessionId)
          if (session !== undefined && (target.agentName === null || target.agentName === undefined || target.agentName === agent.name)) {
            return { flow, agent, session }
          }
        }
      }
    }
    if (target.agentName) {
      for (const flow of ordered) {
        const agent = flow.agents.find(entry => entry.name === target.agentName)
        if (agent === undefined) continue
        const session = (target.sessionId ? agent.sessions.find(entry => entry.session === target.sessionId) : undefined)
          ?? agent.sessions.find(entry => entry.available !== false)
          ?? agent.sessions[0]
        if (session !== undefined) return { flow, agent, session }
      }
    }
    return null
  }

  function openPushApprovals(target: PushOpenTarget) {
    setPushSettingsOpen(false)
    setPushSettingsReturnToSettings(false)
    setSheet(null)
    setDrawerOpen(false)
    setManagement(null)
    closeConversationNow()
    const flow = flows?.find(entry => entry.id === target.flowId)
    if (flow !== undefined) {
      window.localStorage.setItem(SELECTED_FLOW_KEY, flow.id)
      setSelectedFlowId(flow.id)
    }
    setTab('approvals')
  }

  function openPushConversation(target: PushOpenTarget) {
    const found = findPushConversationTarget(target)
    setPushSettingsOpen(false)
    setPushSettingsReturnToSettings(false)
    setSheet(null)
    setDrawerOpen(false)
    setManagement(null)
    if (found === null) {
      setTab('conversations')
      return
    }
    window.localStorage.setItem(SELECTED_FLOW_KEY, found.flow.id)
    setSelectedFlowId(found.flow.id)
    previousTabRef.current = 'conversations'
    setTab('conversations')
    setActiveAgentName(found.agent.name)
    setActiveSessionId(found.session.session)
    setConversationData(null)
    setConversationError(null)
    setConversationLoading(true)
    window.history.pushState({ ...window.history.state, sessionFlowsConversation: true }, '')
  }

  function applyPushTarget(target: PushOpenTarget) {
    if (target.type === 'notifications') {
      setSheet(null)
      setDrawerOpen(false)
      setManagement(null)
      setPushSettingsReturnToSettings(false)
      setPushSettingsOpen(true)
      void push.refresh()
      return
    }
    if (target.type === 'approvals') {
      openPushApprovals(target)
      return
    }
    openPushConversation(target)
  }

  function selectFlow(flowId: string) {
    window.localStorage.setItem(SELECTED_FLOW_KEY, flowId)
    setSelectedFlowId(flowId)
    setDrawerOpen(false)
    setActiveAgentName(null)
    setActiveSessionId(null)
    setConversationData(null)
    setConversationError(null)
    setConversationLoading(false)
  }

  async function decide(actionId: string, decision: 'allow' | 'deny') {
    if (decidingId !== null) return
    setDecidingId(actionId)
    setDecisionError('')
    try {
      await decideAction(actionId, decision)
      setNotifications(previous => ({
        ...previous,
        actions: previous.actions.filter(action => action.id !== actionId),
      }))
      await Promise.all([
        refreshFlows(),
        refreshNotifications(),
        refreshActivity(),
        refreshConversation(false),
      ])
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure()
        return
      }
      setDecisionError('Não foi possível registrar a decisão. Tente novamente.')
    } finally {
      setDecidingId(null)
    }
  }

  async function sendMessage(text: string) {
    const sessionId = activeSessionIdRef.current
    const flowId = selectedFlowIdRef.current
    if (sessionId === null || flowId === null) return
    try {
      await sendChatMessage(sessionId, text, flowId)
    } catch (error) {
      if (isAuthError(error)) handleAuthFailure()
      throw error
    }
    await refreshConversation(false)
    void refreshNotifications()
  }

  async function cancelQueue(itemId: string) {
    const sessionId = activeSessionIdRef.current
    if (sessionId === null) return
    try {
      await cancelQueuedMessage(sessionId, itemId)
    } catch (error) {
      if (isAuthError(error)) handleAuthFailure()
      throw error
    }
    await refreshConversation(false)
    void refreshNotifications()
  }

  async function installApp() {
    if (installPrompt === null) return
    const prompt = installPrompt
    setInstallPrompt(null)
    await prompt.prompt()
    await prompt.userChoice.catch(() => null)
    setInstalled(isStandalone())
  }

  if (auth === 'unauthenticated') {
    return <PairingScreen onAuthenticated={() => setAuthRetry(value => value + 1)} />
  }
  if (auth === 'checking') return <BootScreen offline={false} onRetry={() => setAuthRetry(value => value + 1)} />
  if (auth === 'offline') return <BootScreen offline onRetry={() => setAuthRetry(value => value + 1)} />
  if (flows === null) return <BootScreen offline={false} onRetry={() => setAuthRetry(value => value + 1)} />

  return (
    <div className="app">
      {pushSettingsOpen ? (
        <PushSettingsScreen
          push={push}
          flows={flows}
          selectedFlowId={selectedFlowId}
          onClose={closePushSettings}
        />
      ) : management !== null ? (
        <FlowManagement
          selectedFlowId={selectedFlowId}
          initial={management}
          onClose={() => setManagement(null)}
          onOpenFlow={(flowId) => { void openFlowFromManagement(flowId) }}
          onDataChanged={() => {
            void refreshFlows()
            void refreshNotifications()
            void refreshActivity()
          }}
          onAuthExpired={handleAuthFailure}
        />
      ) : activeAgent !== null && activeAgentName !== null && activeSessionId !== null ? (
        <ConversationScreen
          key={activeSessionId}
          agent={activeAgent}
          activeSessionId={activeSessionId}
          states={states}
          unreadBySession={unreadSessions}
          conversation={conversationData}
          loading={conversationLoading}
          error={conversationError}
          banner={bannerSession === undefined ? null : { sessionId: bannerSession.session, label: bannerSession.label }}
          onBanner={() => {
            if (bannerSession === undefined) return
            setConversationData(null)
            setConversationError(null)
            setConversationLoading(true)
            setActiveSessionId(bannerSession.session)
          }}
          onSelectSession={(sessionId) => {
            setConversationData(null)
            setConversationError(null)
            setConversationLoading(true)
            setActiveSessionId(sessionId)
          }}
          onBack={closeConversation}
          onSend={sendMessage}
          onCancelQueue={cancelQueue}
          onRetry={() => { void refreshConversation(true) }}
        />
      ) : (
        <>
          {tab === 'conversations' ? (
            <ConversationsScreen
              flow={selectedFlow}
              flowMuted={selectedFlowMuted}
              states={states}
              unreadByAgent={unreadAgents}
              latestByAgent={latestByAgent}
              onOpenAgent={(agentName) => openAgent(agentName, 'conversations')}
              onMenu={() => setDrawerOpen(true)}
              onFlow={() => setDrawerOpen(true)}
              onNewContact={openNewContactFromMain}
            />
          ) : null}
          {tab === 'group' ? (
            <GroupScreen
              key={selectedFlow?.id ?? 'no-flow'}
              flow={selectedFlow}
              flowMuted={selectedFlowMuted}
              states={states}
              events={activity}
              loading={activityLoading}
              error={activityError}
              onOpenAgent={(agentName) => openAgent(agentName, 'group')}
              onMenu={() => setDrawerOpen(true)}
              onFlow={() => setDrawerOpen(true)}
              onRetry={() => { void refreshActivity() }}
            />
          ) : null}
          {tab === 'approvals' ? (
            <ApprovalsScreen
              flow={selectedFlow}
              flowMuted={selectedFlowMuted}
              notifications={notifications}
              nativeGroups={nativeGroups}
              decidingId={decidingId}
              decisionError={decisionError !== '' ? decisionError : notificationsError !== null ? 'Não foi possível carregar as aprovações.' : ''}
              onDecide={(actionId, decision) => { void decide(actionId, decision) }}
              onMenu={() => setDrawerOpen(true)}
              onFlow={() => setDrawerOpen(true)}
            />
          ) : null}
          {tab === 'explore' ? (
            <ExploreScreen
              onOpenBase={(flow, notice) => openManagement({ kind: 'base', flow, notice })}
              onAuthExpired={handleAuthFailure}
              onNestedChange={setExploreNested}
            />
          ) : null}
          {!exploreNested ? (
            <BottomNav tab={tab} approvalCount={approvalCount} onChange={setTab} />
          ) : null}

          {drawerOpen ? (
            <FlowDrawer
              flows={flows}
              selectedFlowId={selectedFlowId}
              notifications={notifications}
              notificationsActive={push.status === 'active'}
              mutedFlowIds={mutedFlowIds}
              pushError={push.actionError}
              onSelect={selectFlow}
              onClose={() => setDrawerOpen(false)}
              onNewFlow={() => openManagement({ kind: 'new' })}
              onManage={() => openManagement({ kind: 'list' })}
              onSettings={() => { setSheetAndCloseDrawer({ type: 'settings' }); void push.refresh() }}
              onToggleFlowNotifications={push.setFlowMuted}
              onOpenNotifications={openPushSettingsFromDrawer}
            />
          ) : null}
          {sheet?.type === 'settings' ? (
            <SettingsSheet
              installed={installed}
              canInstall={installPrompt !== null}
              pushSummary={push.summary}
              onInstall={() => { void installApp() }}
              onOpenNotifications={openPushSettingsFromSettings}
              onClose={() => setSheet(null)}
            />
          ) : null}
        </>
      )}

      {live !== 'connected' ? (
        <div className="live-note" role="status" aria-live="polite">
          {live === 'connecting' ? 'Conectando…' : 'Reconectando…'}
        </div>
      ) : null}
    </div>
  )
}
