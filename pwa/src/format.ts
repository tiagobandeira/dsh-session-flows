import type {
  ActionRequest,
  ActivityEvent,
  Agent,
  AgentState,
  ConversationMessage,
  Flow,
  NativeApprovalGroup,
  NotificationsPayload,
  Session,
  Tone,
} from './types'

const PARTICLES = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'com'])

export function initials(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(word => word !== '' && !PARTICLES.has(word.toLocaleLowerCase('pt-BR')))
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}

export function flowInitial(name: string): string {
  const clean = name.trim()
  return clean === '' ? '?' : clean[0].toUpperCase()
}

export function shortAgent(name: string): string {
  return name.replace(/\s+DSH$/iu, '').trim() || name
}

export function participantParts(label: string): { agent: string; session: string } {
  const separator = label.indexOf(' — ')
  if (separator === -1) return { agent: label, session: '' }
  return { agent: label.slice(0, separator).trim(), session: label.slice(separator + 3).trim() }
}

export function participantDisplay(label: string): string {
  const parts = participantParts(label)
  return parts.session === '' ? parts.agent : `${parts.agent} › ${parts.session}`
}

export function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return ''
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function dateKey(timestamp: number): string {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return ''
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function dateLabel(timestamp: number, now = new Date()): string {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return ''
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const difference = Math.round((startOfToday - startOfDate) / 86_400_000)
  if (difference === 0) return 'Hoje'
  if (difference === 1) return 'Ontem'
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export type SessionStatus = 'free' | 'busy' | 'approval' | 'waiting' | 'checking' | 'unavailable'

export function sessionStatus(session: Session): SessionStatus {
  if (session.available === false) return 'unavailable'
  const pending = Array.isArray(session.pendingInput) ? session.pendingInput : []
  if (session.statusStale === true) {
    return pending.includes('approval') ? 'approval' : 'checking'
  }
  if (pending.includes('approval')) return 'approval'
  if (pending.length > 0) return 'waiting'
  return session.status === 'running' ? 'busy' : 'free'
}

export function sessionTone(status: SessionStatus): Tone {
  if (status === 'free') return 'green'
  if (status === 'busy' || status === 'waiting') return 'amber'
  if (status === 'approval') return 'blue'
  return 'muted'
}

export function sessionStatusLabel(status: SessionStatus): string {
  switch (status) {
    case 'busy': return 'trabalhando'
    case 'approval': return 'aguardando aprovação'
    case 'waiting': return 'aguardando'
    case 'checking': return 'verificando'
    case 'unavailable': return 'indisponível'
    default: return 'livre'
  }
}

function agentStateFromSessions(
  agent: Agent,
  flow: Flow,
  pending: NotificationsPayload['pending'],
  actions: ActionRequest[],
): AgentState {
  const sessions = agent.sessions
  if (sessions.length === 0 || sessions.every(session => session.available === false)) {
    return { key: 'unavailable', short: 'indisponível', label: 'indisponível', tone: 'muted' }
  }

  const agentBySession = new Map<string, string>()
  for (const participant of flow.agents) {
    for (const session of participant.sessions) agentBySession.set(session.session, participant.name)
  }
  const sessionIds = new Set(sessions.map(session => session.session))

  if (sessions.some(session => Array.isArray(session.pendingInput) && session.pendingInput.includes('approval'))) {
    return { key: 'approval', short: 'aprovação', label: 'aguardando aprovação', tone: 'blue' }
  }
  if (actions.some(action => sessionIds.has(action.sourceSessionId) || sessionIds.has(action.targetSessionId))) {
    return { key: 'permission', short: 'permissão', label: 'aguardando sua permissão', tone: 'blue' }
  }
  if (sessions.some(session => session.status === 'running' && session.statusStale !== true)) {
    return { key: 'working', short: 'trabalhando', label: 'trabalhando', tone: 'amber' }
  }

  const answering = pending.find(request => (
    typeof request.targetSessionId === 'string' && sessionIds.has(request.targetSessionId)
  ))
  if (answering !== undefined) {
    const from = typeof answering.sourceSessionId === 'string'
      ? agentBySession.get(answering.sourceSessionId)
      : undefined
    return { key: 'answering', short: 'respondendo', label: from ? `respondendo a ${from}` : 'respondendo', tone: 'amber' }
  }

  const waiting = pending.find(request => (
    typeof request.sourceSessionId === 'string' && sessionIds.has(request.sourceSessionId)
  ))
  if (waiting !== undefined) {
    const to = typeof waiting.targetSessionId === 'string'
      ? agentBySession.get(waiting.targetSessionId)
      : undefined
    return { key: 'waiting', short: 'aguardando', label: to ? `aguardando ${to}` : 'aguardando resposta', tone: 'amber' }
  }

  if (sessions.some(session => session.statusStale === true)) {
    return { key: 'unknown', short: 'verificando', label: 'verificando', tone: 'muted' }
  }
  if (sessions.some(session => Array.isArray(session.pendingInput) && session.pendingInput.length > 0)) {
    return { key: 'waiting', short: 'aguardando', label: 'aguardando', tone: 'amber' }
  }
  return { key: 'free', short: 'livre', label: 'livre', tone: 'green' }
}

export function groupAgentStates(flow: Flow, notifications: NotificationsPayload): Map<string, AgentState> {
  const states = new Map<string, AgentState>()
  for (const agent of flow.agents) {
    states.set(agent.name, agentStateFromSessions(agent, flow, notifications.pending, notifications.actions))
  }
  return states
}

export function unreadBySession(notifications: NotificationsPayload): Map<string, number> {
  const counts = new Map<string, number>()
  for (const notification of notifications.unread) {
    counts.set(notification.sessionId, (counts.get(notification.sessionId) ?? 0) + 1)
  }
  return counts
}

export function unreadByAgent(flow: Flow, notifications: NotificationsPayload): Map<string, number> {
  const bySession = unreadBySession(notifications)
  const counts = new Map<string, number>()
  for (const agent of flow.agents) {
    counts.set(agent.name, agent.sessions.reduce((total, session) => total + (bySession.get(session.session) ?? 0), 0))
  }
  return counts
}

export function actionsForFlow(actions: ActionRequest[], flowId: string | null): ActionRequest[] {
  if (flowId === null) return []
  return actions.filter(action => action.flowId === flowId)
}

export function nativeApprovalGroups(flow: Flow | null): NativeApprovalGroup[] {
  if (flow === null) return []
  const groups: NativeApprovalGroup[] = []
  for (const agent of flow.agents) {
    const sessions = agent.sessions.filter(session => (
      Array.isArray(session.pendingInput) && session.pendingInput.includes('approval')
    ))
    if (sessions.length > 0) groups.push({ agent, sessions })
  }
  return groups
}

export function flowApprovalCount(notifications: NotificationsPayload, flowId: string | null): number {
  return actionsForFlow(notifications.actions, flowId).length
}

export function navApprovalCount(flow: Flow | null, notifications: NotificationsPayload): number {
  if (flow === null) return 0
  return actionsForFlow(notifications.actions, flow.id).length + nativeApprovalGroups(flow).length
}

export function latestActivityByAgent(agents: Agent[], events: ActivityEvent[]): Map<string, ActivityEvent> {
  const latest = new Map<string, ActivityEvent>()
  for (const event of events) {
    for (const name of new Set([event.actorAgent, event.targetAgent])) {
      if (name === '' || !agents.some(agent => agent.name === name)) continue
      const current = latest.get(name)
      if (current === undefined || event.createdAt > current.createdAt) latest.set(name, event)
    }
  }
  return latest
}

export function agentPreview(agent: Agent, event: ActivityEvent | undefined): string {
  if (event !== undefined && event.text.trim() !== '') return event.text.trim()
  if (agent.role.trim() !== '') return agent.role.trim()
  return 'Sem atividade recente'
}

export function activityHeader(event: ActivityEvent, states: Map<string, AgentState>): string {
  const actor = event.actorAgent || event.actor
  const target = event.targetAgent || event.target
  if (event.kind === 'status') {
    const state = states.get(event.actorAgent)
    return `${shortAgent(actor)} · ${state?.short ?? 'atividade'}`
  }
  if (target === '') return shortAgent(actor)
  return `${shortAgent(actor)} → ${shortAgent(target)}`
}

export function activityTime(event: ActivityEvent): string {
  const time = formatTime(event.createdAt)
  if (time === '') return ''
  return event.kind === 'status' ? `atualizado ${time}` : time
}

export function actionTitle(action: ActionRequest): string {
  const source = participantParts(action.sourceLabel).agent
  const target = participantParts(action.targetLabel).agent
  return `${shortAgent(source)} → ${shortAgent(target)} (${action.flowName})`
}

export function messageLabel(message: ConversationMessage, agentName: string): string {
  if (message.role === 'assistant') return agentName
  if (message.flow === null) return 'Você'
  if (message.flow.outgoing === true) return `Para ${participantDisplay(message.flow.to)}`
  return `De ${participantDisplay(message.flow.from)}`
}

export function messageBody(message: ConversationMessage): string {
  if (message.flow !== null && message.flow.body.trim() !== '') return message.flow.body
  return message.text
}

export function messageIsSelf(message: ConversationMessage): boolean {
  return message.role === 'user' && message.flow === null
}

export function isFlowMessage(message: ConversationMessage): boolean {
  return message.role === 'user' && message.flow !== null
}
