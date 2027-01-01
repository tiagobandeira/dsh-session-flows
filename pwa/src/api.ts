import type {
  ActivityPayload,
  ConversationPayload,
  FlowPayload,
  NotificationsPayload,
  PairingCredential,
  PairingStatus,
  PairingTicket,
} from './types'

const API = '/api/session-flows'

export class ApiError extends Error {
  readonly kind: 'auth' | 'forbidden' | 'http' | 'network' | 'response'
  readonly status?: number
  readonly code?: string

  constructor(kind: ApiError['kind'], options: { status?: number; code?: string } = {}) {
    super(kind)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status
    this.code = options.code
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(init.headers ?? {}),
      },
      body: init.body,
    })
  } catch {
    throw new ApiError('network')
  }

  if (!response.ok) {
    let code: string | undefined
    try {
      const payload = await response.json() as { error?: unknown }
      if (typeof payload?.error === 'string') code = payload.error
    } catch {
      code = undefined
    }
    if (response.status === 401) throw new ApiError('auth', { status: 401, code })
    if (response.status === 403) {
      // DSH's own auth/cross-site rejection has no plugin error code. The
      // plugin's action routes use 403 with a specific code (e.g. not-managed).
      if (code === undefined) throw new ApiError('auth', { status: 403 })
      throw new ApiError(code === 'forbidden' ? 'forbidden' : 'http', { status: 403, code })
    }
    throw new ApiError('http', { status: response.status, code })
  }

  try {
    return await response.json() as T
  } catch {
    throw new ApiError('response')
  }
}

export function isAuthError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.kind === 'auth'
}

export function fetchFlows(): Promise<FlowPayload> {
  return request<FlowPayload>(API)
}

export function fetchNotifications(): Promise<NotificationsPayload> {
  return request<NotificationsPayload>(`${API}/notifications`)
}

export function fetchActivity(flowId: string): Promise<ActivityPayload> {
  const query = new URLSearchParams({ flowId })
  return request<ActivityPayload>(`${API}/activity?${query.toString()}`)
}

export function fetchConversation(sessionId: string, flowId: string): Promise<ConversationPayload> {
  const query = new URLSearchParams({ sessionId, flowId })
  return request<ConversationPayload>(`${API}/conversation?${query.toString()}`)
}

export async function sendChatMessage(sessionId: string, text: string, flowId: string): Promise<void> {
  const payload = await request<{ accepted?: boolean }>(`${API}/prompt`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'send-chat-message' },
    body: JSON.stringify({
      sessionId,
      text,
      requestId: `session-flows:chat:${crypto.randomUUID()}`,
      flowId,
    }),
  })
  if (payload?.accepted !== true) throw new ApiError('response')
}

export async function cancelQueuedMessage(sessionId: string, itemId: string): Promise<void> {
  const payload = await request<{ accepted?: boolean }>(`${API}/queue`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'cancel-queued-message' },
    body: JSON.stringify({ sessionId, itemId }),
  })
  if (payload?.accepted !== true) throw new ApiError('response')
}

export async function decideAction(actionId: string, decision: 'allow' | 'deny'): Promise<void> {
  const payload = await request<{ decided?: boolean }>(`${API}/actions/decide`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'decide-action' },
    body: JSON.stringify({ actionId, decision }),
  })
  if (payload?.decided !== true) throw new ApiError('response')
}

export async function markSessionRead(sessionId: string): Promise<void> {
  const payload = await request<{ read?: number }>(`${API}/notifications/read`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'read-notifications' },
    body: JSON.stringify({ sessionId }),
  })
  if (typeof payload?.read !== 'number') throw new ApiError('response')
}

export class PairingError extends Error {
  readonly status?: number
  readonly kind: 'http' | 'network' | 'response'

  constructor(kind: PairingError['kind'], status?: number) {
    super(kind)
    this.name = 'PairingError'
    this.kind = kind
    this.status = status
  }
}

async function pairingJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: init.method ?? 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: init.body,
    })
  } catch {
    throw new PairingError('network')
  }
  if (!response.ok) throw new PairingError('http', response.status)
  try {
    return await response.json() as T
  } catch {
    throw new PairingError('response')
  }
}

export async function requestPairing(credential: PairingCredential): Promise<PairingTicket> {
  const ticket = await pairingJson<PairingTicket>('/pairing/request', {
    body: JSON.stringify(credential),
  })
  if (
    !ticket
    || typeof ticket.code !== 'string'
    || !/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/u.test(ticket.code)
    || !Number.isSafeInteger(ticket.expiresInMs)
    || ticket.expiresInMs <= 0
    || !Number.isSafeInteger(ticket.pollIntervalMs)
    || ticket.pollIntervalMs <= 0
  ) {
    throw new PairingError('response')
  }
  return ticket
}

export async function pollPairing(credential: PairingCredential): Promise<PairingStatus> {
  const result = await pairingJson<PairingStatus>('/pairing/status', {
    body: JSON.stringify(credential),
  })
  if (
    !result
    || !['pending', 'completed', 'expired', 'denied', 'cancelled'].includes(result.status)
  ) {
    throw new PairingError('response')
  }
  return result
}

export async function cancelPairing(credential: PairingCredential): Promise<void> {
  try {
    await pairingJson<unknown>('/pairing/cancel', { body: JSON.stringify(credential) })
  } catch {
    // The Host request expires on its own.
  }
}
