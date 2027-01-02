export type Tab = 'conversations' | 'group' | 'explore' | 'approvals'
export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'offline'
export type Tone = 'green' | 'amber' | 'blue' | 'muted'
export type SessionRuntimeStatus = 'running' | 'idle' | null

export interface Session {
  label: string
  workspace: string
  session: string
  available: boolean
  error: string | null
  title: string | null
  status: SessionRuntimeStatus
  pendingInput?: string[]
  statusStale?: boolean
  statusCheckedAt?: number
}

export interface Agent {
  name: string
  role: string
  instructions?: string
  sessions: Session[]
}

export interface Flow {
  id: string
  file: string
  name: string
  instructions: string
  agents: Agent[]
}

export interface FlowPayload {
  directory: string
  missing: boolean
  errors: FlowFileError[]
  flows: Flow[]
  catalog: unknown
  catalogError: boolean
}

export interface FlowFileError {
  file?: string
  code?: string
  params?: Record<string, unknown>
  debug?: string
  [key: string]: unknown
}

export interface CatalogSession {
  id: string
  title: string | null
  agentPreset: string | null
}

export interface CatalogWorkspace {
  id: string
  path: string
  title: string
  sessions: CatalogSession[]
}

export interface CatalogPreset {
  id: string
  name: string
  description: string
  broken: string | null
}

export interface Catalog {
  workspaces: CatalogWorkspace[]
  presets: CatalogPreset[]
}

export interface CatalogPayload {
  catalog: Catalog | null
  catalogError: boolean
}

export interface FlowSaveResponse {
  flowId: string
  flow: Flow
}

export interface CreatedSession {
  sessionId: string
  title: string | null
  titleError: string | null
}

export interface GeneratedFlow {
  name: string
  instructions: string
  agents: Array<{
    name: string
    role: string
    instructions: string
    sessions: Array<{ label: string; workspace: string; session: string }>
  }>
}

export interface GenerateFlowResponse {
  flow: GeneratedFlow
  model?: { provider: string; model: string }
}

export interface InstructionsSaveResponse {
  flowId: string
  instructions: string
}

export interface UnreadNotification {
  id: string
  sessionId: string
  kind: 'request' | 'reply'
  flowName: string
  from: string
  to: string
  createdAt: number
}

export interface PendingRequest {
  requestId: string
  flowId?: string
  flowName?: string
  sourceSessionId?: string
  targetSessionId?: string
  sourceAgentName?: string
  targetAgentName?: string
  sourceLabel?: string
  targetLabel?: string
  text?: string
  [key: string]: unknown
}

export interface ActionRequest {
  id: string
  flowId: string
  flowName: string
  sourceSessionId: string
  sourceLabel: string
  sourceWorkspace?: string
  targetSessionId: string
  targetLabel: string
  targetWorkspace?: string
  text: string
  createdAt: number
}

export interface NotificationsPayload {
  unread: UnreadNotification[]
  pending: PendingRequest[]
  actions: ActionRequest[]
}

export interface ActivityEvent {
  id: string
  flowId: string
  flowName: string
  kind: string
  actor: string
  actorAgent: string
  target: string
  targetAgent: string
  sourceSessionId: string
  targetSessionId: string
  requestId: string
  text: string
  createdAt: number
}

export interface ActivityPayload {
  events: ActivityEvent[]
}

export interface FlowMessage {
  flowName: string
  from: string
  to: string
  reply: boolean
  body: string
  outgoing?: boolean
}

export interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  flow: FlowMessage | null
  seq: number
  time: number
}

export interface QueueEntry {
  id: string
  text: string
  managed: boolean
  nonTextTypes: string[]
}

export interface ConversationPayload {
  sessionId: string
  messages: ConversationMessage[]
  hasMore: boolean
  queue: QueueEntry[]
}

export interface AgentState {
  key: 'approval' | 'permission' | 'working' | 'answering' | 'waiting' | 'unknown' | 'free' | 'unavailable'
  short: string
  label: string
  tone: Tone
}

export interface ActiveConversation {
  agentName: string
  sessionId: string
  previousTab: Tab
}

export interface NativeApprovalGroup {
  agent: Agent
  sessions: Session[]
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type SheetState = { type: 'settings' } | null

export interface PairingTicket {
  id: string
  secret: string
  code: string
  authority: string
  sourceIp: string | null
  expiresInMs: number
  pollIntervalMs: number
}

export interface PairingStatus {
  status: 'pending' | 'completed' | 'expired' | 'denied' | 'cancelled'
}

export interface PairingCredential {
  id: string
  secret: string
}

export type PushCategory = 'dshPermission' | 'pluginAuthorization' | 'reply'
export type PushCategories = Record<PushCategory, boolean>

export interface PushDevice {
  clientId: string | null
  enabled: boolean
  categories: PushCategories
  mutedFlowIds: string[]
  hasSubscription: boolean
}

export interface PushStatusResponse {
  publicKey: string
  device: PushDevice
  known: boolean
}

export interface PushPreferencesPatch {
  enabled?: boolean
  categories?: Partial<PushCategories>
  mutedFlowIds?: string[]
}

export interface PushPresenceUpdate {
  visible: boolean
  view?: string | null
  flowId?: string | null
  sessionId?: string | null
}
