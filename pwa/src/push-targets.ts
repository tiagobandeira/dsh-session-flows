export type PushOpenTargetType = 'approvals' | 'conversation' | 'notifications'

export interface PushOpenTarget {
  type: PushOpenTargetType
  flowId?: string | null
  sessionId?: string | null
  agentName?: string | null
}

function targetType(value: unknown): PushOpenTargetType | null {
  return value === 'approvals' || value === 'conversation' || value === 'notifications'
    ? value
    : null
}

export function readPushTargetFromLocation(): PushOpenTarget | null {
  const query = new URLSearchParams(window.location.search)
  const type = targetType(query.get('open'))
  if (type === null) return null
  return {
    type,
    flowId: query.get('flow') ?? null,
    sessionId: query.get('session') ?? null,
    agentName: query.get('agent') ?? null,
  }
}

export function targetFromServiceWorkerData(value: unknown): PushOpenTarget | null {
  if (value === null || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (record.type !== 'session-flows:push-open') return null
  const type = targetType(record.target)
  if (type === null) return null
  return {
    type,
    flowId: typeof record.flowId === 'string' ? record.flowId : null,
    sessionId: typeof record.sessionId === 'string' ? record.sessionId : null,
    agentName: typeof record.agentName === 'string' ? record.agentName : null,
  }
}

export function clearPushQuery(): void {
  const url = new URL(window.location.href)
  if (!['open', 'flow', 'session', 'agent'].some(key => url.searchParams.has(key))) return
  for (const key of ['open', 'flow', 'session', 'agent']) url.searchParams.delete(key)
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}
