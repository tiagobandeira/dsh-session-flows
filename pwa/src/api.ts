import type {
  ActivityPayload,
  CatalogPayload,
  ConversationPayload,
  CreatedSession,
  FlowPayload,
  FlowSaveResponse,
  GenerateFlowResponse,
  GeneratedFlow,
  InstructionsSaveResponse,
  NotificationsPayload,
  PairingCredential,
  PairingStatus,
  PairingTicket,
  PushDevice,
  PushPreferencesPatch,
  PushPresenceUpdate,
  PushStatusResponse,
} from './types'
import type {
  ExploreJob,
  ExploreModel,
  ExploreModelInput,
  ExploreModelsPayload,
  ExploreStartResponse,
  ExploreSuggestionsPayload,
} from './explore/types'
import { newId } from './ids'

const API = '/api/session-flows'

export class ApiError extends Error {
  readonly kind: 'auth' | 'forbidden' | 'http' | 'network' | 'response' | 'aborted'
  readonly status?: number
  readonly code?: string
  readonly payload?: unknown

  constructor(kind: ApiError['kind'], options: { status?: number; code?: string; payload?: unknown } = {}) {
    super(kind)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status
    this.code = options.code
    this.payload = options.payload
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      keepalive: init.keepalive,
      signal: init.signal,
      headers: {
        Accept: 'application/json',
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(init.headers ?? {}),
      },
      body: init.body,
    })
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'AbortError'
      || (error as { name?: string } | null)?.name === 'TimeoutError') {
      throw new ApiError('aborted')
    }
    throw new ApiError('network')
  }

  if (!response.ok) {
    let code: string | undefined
    let failurePayload: unknown
    try {
      failurePayload = await response.json()
      const error = (failurePayload as { error?: unknown })?.error
      if (typeof error === 'string') code = error
    } catch {
      code = undefined
    }
    if (response.status === 401) throw new ApiError('auth', { status: 401, code, payload: failurePayload })
    if (response.status === 403) {
      // DSH's own auth/cross-site rejection has no plugin error code. The
      // plugin's action routes use 403 with a specific code (e.g. not-managed).
      if (code === undefined) throw new ApiError('auth', { status: 403, payload: failurePayload })
      throw new ApiError(code === 'forbidden' ? 'forbidden' : 'http', { status: 403, code, payload: failurePayload })
    }
    throw new ApiError('http', { status: response.status, code, payload: failurePayload })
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

export function fetchCatalog(): Promise<CatalogPayload> {
  return request<CatalogPayload>(`${API}/catalog`)
}

export async function saveFlowDefinition(
  flowId: string | null,
  flow: { name: string; instructions: string; agents: GeneratedFlow['agents'] },
  signal?: AbortSignal,
): Promise<FlowSaveResponse> {
  const payload = await request<FlowSaveResponse>(`${API}/flows`, {
    method: 'POST',
    signal,
    headers: { 'X-Session-Flows-Action': 'save-flow' },
    body: JSON.stringify({
      ...(flowId === null ? {} : { flowId }),
      name: flow.name,
      instructions: flow.instructions,
      agents: flow.agents,
    }),
  })
  if (typeof payload?.flowId !== 'string' || payload.flowId === '') throw new ApiError('response')
  return payload
}

export async function deleteFlow(flowId: string): Promise<void> {
  const payload = await request<{ deleted?: boolean }>(`${API}/flows/delete`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'delete-flow' },
    body: JSON.stringify({ flowId }),
  })
  if (payload?.deleted !== true) throw new ApiError('response')
}

export async function saveFlowInstructions(
  flowId: string,
  instructions: string,
  baseline: string,
): Promise<InstructionsSaveResponse> {
  const payload = await request<InstructionsSaveResponse>(`${API}/instructions`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'save-instructions' },
    body: JSON.stringify({ flowId, instructions, baseline }),
  })
  if (payload?.flowId !== flowId || typeof payload.instructions !== 'string') throw new ApiError('response')
  return payload
}

export async function fetchGenerateFlow(
  objective: string,
  sessions: Array<{ id: string; title: string; workspace: string; workspaceTitle: string }>,
  signal?: AbortSignal,
): Promise<GenerateFlowResponse> {
  const payload = await request<GenerateFlowResponse>(`${API}/generate`, {
    method: 'POST',
    signal,
    headers: { 'X-Session-Flows-Action': 'generate-flow' },
    body: JSON.stringify({ objective, sessions }),
  })
  if (
    payload === null
    || typeof payload !== 'object'
    || payload.flow === null
    || typeof payload.flow !== 'object'
    || typeof payload.flow.name !== 'string'
    || typeof payload.flow.instructions !== 'string'
    || !Array.isArray(payload.flow.agents)
  ) {
    throw new ApiError('response')
  }
  return payload
}

export async function createDshSession(
  workspaceId: string,
  agentPreset: string | null,
  title: string,
): Promise<CreatedSession> {
  const payload = await request<CreatedSession>(`${API}/sessions`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'create-session' },
    body: JSON.stringify({
      workspaceId,
      ...(agentPreset === null || agentPreset === '' ? {} : { agentPreset }),
      ...(title.trim() === '' ? {} : { title: title.trim() }),
    }),
  })
  if (typeof payload?.sessionId !== 'string' || payload.sessionId === '') throw new ApiError('response')
  return payload
}

export function fetchExploreModels(): Promise<ExploreModelsPayload> {
  return request<ExploreModelsPayload>(`${API}/models`)
}

export async function saveExploreModel(input: ExploreModelInput): Promise<ExploreModel> {
  const payload = await request<{ model?: ExploreModel }>(`${API}/models`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'save-model' },
    body: JSON.stringify(input),
  })
  if (
    payload?.model === null
    || typeof payload?.model !== 'object'
    || typeof payload.model.id !== 'string'
    || typeof payload.model.name !== 'string'
    || !Array.isArray(payload.model.agents)
  ) {
    throw new ApiError('response')
  }
  return payload.model
}

export function fetchExploreSuggestions(): Promise<ExploreSuggestionsPayload> {
  return request<ExploreSuggestionsPayload>(`${API}/explore`)
}

export async function startExplore(): Promise<ExploreStartResponse> {
  const payload = await request<ExploreStartResponse>(`${API}/explore`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'explore' },
  })
  if (typeof payload?.jobId !== 'string' || payload.jobId === '') throw new ApiError('response')
  return payload
}

export function fetchExploreJob(jobId: string): Promise<ExploreJob> {
  const query = new URLSearchParams({ jobId })
  return request<ExploreJob>(`${API}/explore/job?${query.toString()}`)
}

export async function cancelExplore(jobId: string): Promise<void> {
  const payload = await request<{ cancelled?: boolean }>(`${API}/explore/cancel`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'cancel-explore' },
    body: JSON.stringify({ jobId }),
  })
  if (typeof payload?.cancelled !== 'boolean') throw new ApiError('response')
}

export async function discardExploreSuggestion(suggestionId: string): Promise<void> {
  const payload = await request<{ discarded?: boolean }>(`${API}/explore/discard`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'discard-suggestion' },
    body: JSON.stringify({ suggestionId }),
  })
  if (payload?.discarded !== true) throw new ApiError('response')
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
      requestId: `session-flows:chat:${newId()}`,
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

export function fetchPushStatus(clientId: string): Promise<PushStatusResponse> {
  const query = new URLSearchParams({ clientId })
  return request<PushStatusResponse>(`${API}/push/status?${query.toString()}`)
}

export async function registerPushSubscription(
  clientId: string,
  subscription: PushSubscriptionJSON,
): Promise<PushDevice> {
  const payload = await request<{ device: PushDevice }>(`${API}/push/subscribe`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'subscribe-push' },
    body: JSON.stringify({ clientId, subscription }),
  })
  if (payload?.device === undefined) throw new ApiError('response')
  return payload.device
}

export async function savePushPreferences(
  clientId: string,
  patch: PushPreferencesPatch,
): Promise<PushDevice> {
  const payload = await request<{ device: PushDevice }>(`${API}/push/preferences`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'save-push-preferences' },
    body: JSON.stringify({ clientId, ...patch }),
  })
  if (payload?.device === undefined) throw new ApiError('response')
  return payload.device
}

export async function sendTestPush(clientId: string): Promise<void> {
  const payload = await request<{ sent?: boolean }>(`${API}/push/test`, {
    method: 'POST',
    headers: { 'X-Session-Flows-Action': 'test-push' },
    body: JSON.stringify({ clientId }),
  })
  if (payload?.sent !== true) throw new ApiError('response')
}

export async function reportPushPresence(
  clientId: string,
  presence: PushPresenceUpdate,
): Promise<void> {
  await request(`${API}/push/presence`, {
    method: 'POST',
    keepalive: true,
    headers: { 'X-Session-Flows-Action': 'push-presence' },
    body: JSON.stringify({ clientId, ...presence }),
  })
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
