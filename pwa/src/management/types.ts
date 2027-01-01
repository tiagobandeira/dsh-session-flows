import type { Catalog, CatalogSession, Flow, FlowFileError } from '../types'

export interface SessionDraft {
  label: string
  workspace: string
  session: string
}

export interface ContactDraft {
  key: string
  name: string
  role: string
  instructions: string
  sessions: SessionDraft[]
}

export interface FlowDraft {
  name: string
  instructions: string
  contacts: ContactDraft[]
}

export interface CatalogSessionChoice extends CatalogSession {
  workspaceId: string
  workspaceTitle: string
  workspacePath: string
}

export interface CatalogLookup {
  workspaces: Array<{
    id: string
    title: string
    path: string
    sessions: CatalogSession[]
  }>
  presets: Catalog['presets']
  sessionsById: Map<string, CatalogSessionChoice>
  sessionsByWorkspace: Map<string, CatalogSessionChoice[]>
}

export interface DraftIssue {
  key: string
  message: string
  severity: 'error' | 'warning'
  contactKey?: string
}

export interface DraftValidation {
  issues: DraftIssue[]
  errorCount: number
}

export interface FlowFileErrorView {
  file: string
  message: string
}

export interface ManagementFlowData {
  flows: Flow[]
  errors: FlowFileError[]
  directory: string
  missing: boolean
}
