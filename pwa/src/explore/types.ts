export interface ExploreModelAgent {
  name: string
  role: string
  instructions: string
  sessionHint: string
}

export interface ExploreModelStage {
  name: string
  owner: string
}

export interface ExploreModel {
  id: string
  source: 'default' | 'user'
  name: string
  tagline: string
  story: string
  result: string
  instructions: string
  teamLabel: string
  agents: ExploreModelAgent[]
  stages: ExploreModelStage[]
  createdAt?: number
  updatedAt?: number
}

export interface ExploreModelsPayload {
  defaultModels: ExploreModel[]
  userModels: ExploreModel[]
}

export interface ExploreModelInput {
  id?: string
  name: string
  tagline?: string
  story?: string
  result?: string
  instructions: string
  agents: ExploreModelAgent[]
  stages?: ExploreModelStage[]
}

export interface ExploreSuggestionSession {
  label: string
  workspace: string
  workspaceTitle: string
  session: string
  title: string
}

export interface ExploreSuggestionAgent {
  name: string
  role: string
  instructions: string
  sessions: ExploreSuggestionSession[]
}

export interface ExploreSuggestion {
  id: string
  createdAt: number
  activityAt: number
  name: string
  theme: string
  evidence: string
  description: string
  result: string
  instructions: string
  agents: ExploreSuggestionAgent[]
  sessionCount: number
  workspaceTitles: string[]
  provider?: string
  model?: string
}

export interface ExploreSuggestionsPayload {
  suggestions: ExploreSuggestion[]
}

export type ExploreJobStatus = 'running' | 'done' | 'error' | 'cancelled'

export interface ExploreJob {
  jobId: string
  status: ExploreJobStatus
  stage?: string
  suggestionId?: string
  error?: string
}

export interface ExploreStartResponse {
  jobId: string
  status?: ExploreJobStatus
  stage?: string
}

export interface ExploreApplyAgent {
  name: string
  role: string
  instructions: string
  sessionHint: string
  initialSession?: ExploreSuggestionSession | null
}

export interface ExploreApplySource {
  name: string
  instructions: string
  agents: ExploreApplyAgent[]
  origin: 'model' | 'suggestion'
  modelName: string
}

export interface ExploreChosenSession {
  label: string
  workspace: string
  session: string
  title: string
  workspaceTitle: string
}
