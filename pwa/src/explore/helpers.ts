import { ApiError } from '../api'
import type { GeneratedFlow } from '../types'
import type { ExploreApplySource, ExploreChosenSession, ExploreModel, ExploreSuggestion, ExploreModelInput } from './types'
import type { FlowDraft } from '../management/types'

export function applySourceFromModel(model: ExploreModel): ExploreApplySource {
  return {
    name: model.name,
    instructions: model.instructions,
    origin: 'model',
    modelName: model.name,
    agents: model.agents.map(agent => ({
      name: agent.name,
      role: agent.role,
      instructions: agent.instructions,
      sessionHint: agent.sessionHint,
      initialSession: null,
    })),
  }
}

export function applySourceFromSuggestion(suggestion: ExploreSuggestion): ExploreApplySource {
  return {
    name: suggestion.name,
    instructions: suggestion.instructions,
    origin: 'suggestion',
    modelName: suggestion.name,
    agents: suggestion.agents.map(agent => ({
      name: agent.name,
      role: agent.role,
      instructions: agent.instructions,
      sessionHint: agent.role,
      initialSession: agent.sessions[0] ?? null,
    })),
  }
}

export function flowFromSuggestion(suggestion: ExploreSuggestion): GeneratedFlow {
  return {
    name: suggestion.name,
    instructions: suggestion.instructions,
    agents: suggestion.agents.map(agent => ({
      name: agent.name,
      role: agent.role,
      instructions: agent.instructions,
      sessions: agent.sessions.map(session => ({
        label: session.label,
        workspace: session.workspace,
        session: session.session,
      })),
    })),
  }
}

export function generatedFlowFromApply(
  source: ExploreApplySource,
  chosen: Array<ExploreChosenSession | null>,
): GeneratedFlow {
  return {
    name: source.name,
    instructions: source.instructions,
    agents: source.agents.map((agent, index) => {
      const session = chosen[index]
      if (session === null || session === undefined) {
        throw new Error('missing-session')
      }
      return {
        name: agent.name,
        role: agent.role,
        instructions: agent.instructions,
        sessions: [{
          label: session.label,
          workspace: session.workspace,
          session: session.session,
        }],
      }
    }),
  }
}

export function modelInputFromFlowDraft(draft: FlowDraft): ExploreModelInput {
  return {
    name: draft.name.trim(),
    instructions: draft.instructions,
    agents: draft.contacts.map(contact => ({
      name: contact.name.trim(),
      role: contact.role.trim(),
      instructions: contact.instructions,
      sessionHint: contact.role.trim(),
    })),
    stages: [],
  }
}

export function suggestionCardEvidence(suggestion: ExploreSuggestion): string {
  return `Tema "${suggestion.theme}" em ${suggestion.sessionCount} ${suggestion.sessionCount === 1 ? 'sessão' : 'sessões'} · ${dateLabel(suggestion.activityAt)}`
}

export function dateLabel(timestamp: number, now = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 'sem data'
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const startOfThatDay = new Date(timestamp)
  startOfThatDay.setHours(0, 0, 0, 0)
  const days = Math.round((startOfToday.getTime() - startOfThatDay.getTime()) / 86_400_000)
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}

export interface ExploreErrorView {
  title: string
  body: string
  action: 'retry' | 'defaults'
}

export function exploreErrorView(code: string | null | undefined): ExploreErrorView {
  if (code === 'explore-too-few-sessions') {
    return { title: 'Ainda há poucas sessões', body: 'Converse mais no DSH ou comece por um modelo.', action: 'defaults' }
  }
  if (code === 'explore-no-theme') {
    return { title: 'Nenhum tema recorrente', body: 'Suas conversas recentes são bem diferentes entre si.', action: 'defaults' }
  }
  if (code === 'ai-unavailable') {
    return { title: 'IA indisponível', body: 'Os modelos padrão continuam funcionando.', action: 'retry' }
  }
  if (code === 'explore-timeout') {
    return { title: 'A análise demorou demais', body: 'Nada foi alterado.', action: 'retry' }
  }
  return { title: 'A última análise falhou', body: 'Nada foi alterado. Tente de novo.', action: 'retry' }
}

export function modelSaveErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'model-name-invalid') return 'Dê um nome ao modelo.'
    if (error.code === 'model-agents-invalid' || error.code === 'model-agent-name-invalid') {
      return 'Adicione pelo menos um contato com nome.'
    }
    if (error.code === 'model-agent-name-duplicate') return 'Há contatos com o mesmo nome.'
    if (error.code === 'model-agent-invalid' || error.code === 'model-stage-invalid') {
      return 'O modelo tem um contato ou etapa inválida.'
    }
    if (error.code === 'model-instructions-too-long' || error.code === 'model-too-large') {
      return 'O modelo passou do limite de tamanho.'
    }
    if (error.code === 'default-model-readonly') return 'Modelos padrão não podem ser alterados. Use como base.'
    if (error.code === 'model-not-found') return 'Este modelo não existe mais.'
    if (error.code === 'models-too-large') return 'A lista de modelos passou do limite de tamanho.'
    if (error.code === 'model-invalid') return 'O modelo não pôde ser salvo.'
    if (error.kind === 'forbidden') return 'O servidor recusou a ação.'
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.kind === 'aborted') return 'A operação foi interrompida.'
    if (error.status !== undefined) return `O servidor respondeu com um erro (HTTP ${error.status}).`
  }
  return 'Não foi possível salvar o modelo.'
}

export function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.kind === 'forbidden') return 'O servidor recusou a ação.'
    if (error.kind === 'aborted') return 'A operação foi interrompida.'
    if (error.status !== undefined) return `${fallback} (HTTP ${error.status}).`
  }
  return fallback
}
