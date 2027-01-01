import { ApiError } from '../api'
import type { Catalog, Flow, FlowFileError, GeneratedFlow } from '../types'
import type {
  CatalogLookup,
  CatalogSessionChoice,
  ContactDraft,
  DraftIssue,
  DraftValidation,
  FlowDraft,
  FlowFileErrorView,
  SessionDraft,
} from './types'

const MAX_FLOW_FILE_BYTES = 1024 * 1024
const MAX_INSTRUCTIONS_LENGTH = 100_000

export function newContactDraft(): ContactDraft {
  return {
    key: `contact-${crypto.randomUUID()}`,
    name: '',
    role: '',
    instructions: '',
    sessions: [],
  }
}

export function emptyDraft(): FlowDraft {
  return { name: '', instructions: '', contacts: [] }
}

export function draftFromFlow(flow: Flow): FlowDraft {
  return {
    name: flow.name,
    instructions: flow.instructions ?? '',
    contacts: flow.agents.map((agent, index) => ({
      key: `contact-${flow.id}-${index}`,
      name: agent.name,
      role: agent.role ?? '',
      instructions: agent.instructions ?? '',
      sessions: agent.sessions.map(session => ({
        label: session.label ?? '',
        workspace: session.workspace,
        session: session.session,
      })),
    })),
  }
}

export function draftFromGeneratedFlow(flow: GeneratedFlow): FlowDraft {
  return {
    name: flow.name,
    instructions: flow.instructions,
    contacts: flow.agents.map(agent => ({
      key: `contact-${crypto.randomUUID()}`,
      name: agent.name,
      role: agent.role ?? '',
      instructions: agent.instructions ?? '',
      sessions: agent.sessions.map(session => ({
        label: session.label ?? '',
        workspace: session.workspace,
        session: session.session,
      })),
    })),
  }
}

export function cloneDraft(draft: FlowDraft): FlowDraft {
  return {
    name: draft.name,
    instructions: draft.instructions,
    contacts: draft.contacts.map(contact => ({
      ...contact,
      sessions: contact.sessions.map(session => ({ ...session })),
    })),
  }
}

export function draftToAgents(draft: FlowDraft): GeneratedFlow['agents'] {
  return draft.contacts.map(contact => ({
    name: contact.name,
    role: contact.role,
    instructions: contact.instructions,
    sessions: contact.sessions.map(session => ({
      label: session.label,
      workspace: session.workspace,
      session: session.session,
    })),
  }))
}

export function draftSignature(draft: FlowDraft): string {
  return JSON.stringify({
    name: draft.name,
    instructions: draft.instructions,
    agents: draftToAgents(draft),
  })
}

export function draftSessionIds(draft: FlowDraft): Set<string> {
  const ids = new Set<string>()
  for (const contact of draft.contacts) {
    for (const session of contact.sessions) ids.add(session.session)
  }
  return ids
}

export function buildCatalogLookup(catalog: Catalog | null): CatalogLookup {
  const workspaces = catalog?.workspaces ?? []
  const sessionsById = new Map<string, CatalogSessionChoice>()
  const sessionsByWorkspace = new Map<string, CatalogSessionChoice[]>()
  for (const workspace of workspaces) {
    const choices: CatalogSessionChoice[] = []
    for (const session of workspace.sessions) {
      const choice: CatalogSessionChoice = {
        ...session,
        title: session.title,
        workspaceId: workspace.id,
        workspaceTitle: workspace.title || workspace.path,
        workspacePath: workspace.path,
      }
      sessionsById.set(session.id, choice)
      choices.push(choice)
    }
    sessionsByWorkspace.set(workspace.id, choices)
  }
  return {
    workspaces: workspaces.map(workspace => ({
      id: workspace.id,
      title: workspace.title || workspace.path,
      path: workspace.path,
      sessions: workspace.sessions,
    })),
    presets: catalog?.presets ?? [],
    sessionsById,
    sessionsByWorkspace,
  }
}

export function sessionDisplayTitle(choice: CatalogSessionChoice | undefined, sessionId: string): string {
  const title = choice?.title?.trim()
  return title === undefined || title === '' ? sessionId : title
}

export function workspaceDisplayTitle(choice: CatalogSessionChoice | undefined, fallback: string): string {
  return choice?.workspaceTitle || fallback
}

export function estimateFlowBytes(draft: FlowDraft): number {
  const serialized = `${JSON.stringify({
    name: draft.name,
    instructions: draft.instructions,
    agents: draftToAgents(draft),
  }, null, 2)}\n`
  return new TextEncoder().encode(serialized).length
}

export function validateDraft(
  draft: FlowDraft,
  catalog: CatalogLookup | null,
  catalogLoaded: boolean,
): DraftValidation {
  const issues: DraftIssue[] = []
  let point = 0
  const nextKey = () => `issue-${point++}`

  if (draft.name.trim() === '') {
    issues.push({ key: nextKey(), message: 'Dê um nome ao fluxo', severity: 'error' })
  }
  if (draft.instructions.length > MAX_INSTRUCTIONS_LENGTH) {
    issues.push({
      key: nextKey(),
      message: 'As instruções ultrapassam 100.000 caracteres.',
      severity: 'error',
    })
  }
  if (draft.contacts.length === 0) {
    issues.push({ key: nextKey(), message: 'Adicione pelo menos um contato.', severity: 'error' })
  }

  const usedNames = new Map<string, string>()
  const usedSessions = new Map<string, { contactKey: string; name: string }>()
  for (const contact of draft.contacts) {
    const name = contact.name.trim()
    if (name === '') {
      issues.push({
        key: nextKey(),
        message: 'Adicione um nome ao contato',
        severity: 'error',
        contactKey: contact.key,
      })
    } else {
      const folded = name.toLocaleLowerCase()
      const existing = usedNames.get(folded)
      if (existing !== undefined) {
        issues.push({
          key: nextKey(),
          message: `Nome repetido: já existe "${existing}"`,
          severity: 'error',
          contactKey: contact.key,
        })
      } else {
        usedNames.set(folded, name)
      }
    }

    if (contact.sessions.length === 0) {
      issues.push({
        key: nextKey(),
        message: 'Adicione pelo menos uma sessão',
        severity: 'error',
        contactKey: contact.key,
      })
    }
    for (const session of contact.sessions) {
      if (catalogLoaded && catalog !== null && !catalog.sessionsById.has(session.session)) {
        issues.push({
          key: nextKey(),
          message: 'Sessão removida do DSH: desvincule',
          severity: 'error',
          contactKey: contact.key,
        })
      }
      const existing = usedSessions.get(session.session)
      if (existing !== undefined) {
        const otherName = existing.contactKey === contact.key
          ? (name || 'este contato')
          : (existing.name || 'outro contato')
        issues.push({
          key: nextKey(),
          message: existing.contactKey === contact.key
            ? 'Essa sessão está repetida neste contato.'
            : `Essa sessão já é usada por ${otherName}.`,
          severity: 'error',
          contactKey: contact.key,
        })
      } else {
        usedSessions.set(session.session, { contactKey: contact.key, name: name || 'outro contato' })
      }
    }
  }

  if (estimateFlowBytes(draft) > MAX_FLOW_FILE_BYTES) {
    issues.push({
      key: nextKey(),
      message: 'O arquivo passou de 1 MiB. Reduza as instruções.',
      severity: 'error',
    })
  }

  return {
    issues,
    errorCount: issues.filter(issue => issue.severity === 'error').length,
  }
}

export function contactIssues(issues: DraftIssue[], contactKey: string): DraftIssue[] {
  return issues.filter(issue => issue.contactKey === contactKey)
}

const HOST_ERROR_KEYS: Record<string, string> = {
  'file-too-large': 'O arquivo excede o limite de 1 MiB.',
  'file-read-error': 'Não foi possível ler o arquivo.',
  'invalid-json': 'JSON inválido. Verifique vírgulas, aspas e chaves.',
  'root-not-object': 'A raiz do arquivo deve ser um objeto JSON.',
  'name-invalid': '"name" é obrigatório e deve ser um texto não vazio.',
  'instructions-invalid': '"instructions" deve ser um texto.',
  'agents-invalid': '"agents" deve ser uma lista com pelo menos um contato.',
  'agent-invalid': 'O contato {agent} deve ser um objeto.',
  'agent-name-invalid': 'O contato {agent} precisa de um "name" não vazio.',
  'agent-name-duplicate': 'O contato {agent} repete o nome "{name}".',
  'agent-role-invalid': 'O "role" do contato {agent} deve ser um texto.',
  'agent-instructions-invalid': 'As "instructions" do contato {agent} devem ser um texto.',
  'agent-sessions-invalid': 'O contato {agent} precisa de pelo menos uma sessão em "sessions".',
  'session-invalid': 'A sessão {session} do contato {agent} deve ser um objeto.',
  'session-workspace-invalid': 'A sessão {session} do contato {agent} precisa de um "workspace" não vazio.',
  'session-id-invalid': 'A sessão {session} do contato {agent} precisa de um "session" não vazio.',
  'session-label-invalid': 'O "label" da sessão {session} do contato {agent} deve ser um texto.',
  'session-duplicate': 'A sessão {session} do contato {agent} repete uma sessão já ligada a outro contato.',
  'workspace-not-found': 'O workspace não foi encontrado no DSH.',
  'session-not-found': 'A sessão não foi encontrada no workspace.',
}

function fillParams(template: string, params: Record<string, unknown> | undefined): string {
  if (params === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (
    params[key] === undefined ? match : String(params[key])
  ))
}

export function flowFileErrorView(error: FlowFileError): FlowFileErrorView {
  const file = typeof error.file === 'string' && error.file !== '' ? error.file : 'fluxo'
  if (error.code === 'invalid-json' && (error.params?.line !== undefined || error.params?.column !== undefined)) {
    return {
      file,
      message: `JSON inválido na linha ${String(error.params?.line ?? '?')}, coluna ${String(error.params?.column ?? '?')}`,
    }
  }
  const template = error.code !== undefined ? HOST_ERROR_KEYS[error.code] : undefined
  return {
    file,
    message: template === undefined ? 'Erro desconhecido neste arquivo.' : fillParams(template, error.params),
  }
}

export function flowSaveErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'flow-not-found') return 'O fluxo não existe mais na pasta.'
    if (error.code === 'flow-invalid' || error.code === 'flow-save-failed') {
      const payload = error.payload as { issues?: Array<{ params?: Record<string, unknown>; code?: string }> } | undefined
      const first = payload?.issues?.[0]
      if (first !== undefined) {
        const view = flowFileErrorView({ ...first, file: '' })
        return view.message
      }
    }
    if (error.code === 'instructions-too-long' || error.code === 'flow-too-large' || error.code === 'request-too-large') {
      return 'As instruções deixariam o arquivo do fluxo acima de 1 MiB.'
    }
    if (error.code === 'flow-write-failed') return 'Não foi possível gravar o JSON do fluxo.'
    if (error.code === 'flow-id-invalid') return 'Nome de arquivo de fluxo inválido.'
    if (error.kind === 'forbidden') return 'O servidor recusou a ação. Recarregue a página e tente novamente.'
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.kind === 'aborted') return 'A operação foi interrompida.'
    if (error.status !== undefined) return `O servidor respondeu com um erro (HTTP ${error.status}).`
  }
  return 'Não foi possível salvar o fluxo.'
}

export function sessionCreateErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'workspace-required') return 'Selecione um workspace.'
    if (error.code === 'workspace-not-found') return 'O workspace não foi encontrado no DSH.'
    if (error.kind === 'forbidden') return 'O servidor recusou a ação.'
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.kind === 'aborted') return 'A criação da sessão foi interrompida.'
  }
  return 'Não foi possível criar a sessão DSH.'
}

export function aiErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'objective-required') return 'Descreva o objetivo do fluxo.'
    if (error.code === 'objective-too-long') return 'O objetivo é longo demais.'
    if (error.code === 'sessions-required') return 'Não há sessões disponíveis para a IA escolher.'
    if (error.code === 'ai-unavailable') return 'A IA não está disponível neste Host.'
    if (error.code === 'ai-invalid-proposal') return 'A IA devolveu uma proposta inválida. Tente novamente.'
    if (error.code === 'ai-generation-failed') return 'Não foi possível gerar o fluxo com IA.'
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.kind === 'aborted') return 'A geração foi interrompida.'
  }
  return 'Não foi possível gerar o fluxo com IA.'
}

export function instructionSaveErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'flow-changed') return 'As instruções mudaram em outra aba ou editor.'
    if (error.code === 'flow-not-found') return 'O fluxo não existe mais na pasta.'
    if (error.code === 'instructions-too-long' || error.code === 'flow-too-large') {
      return 'As instruções deixariam o arquivo do fluxo acima de 1 MiB.'
    }
    if (error.kind === 'forbidden') return 'O servidor recusou a ação.'
    if (error.kind === 'auth') return 'A sessão deste app não está autenticada. Pareie novamente.'
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
  }
  return 'Não foi possível salvar as instruções.'
}

export function contactCopyCandidates(flows: Flow[], editingFlowId: string | null, usedSessions: Set<string>): Array<{ key: string; flowName: string; contact: ContactDraft }> {
  const candidates: Array<{ key: string; flowName: string; contact: ContactDraft }> = []
  for (const flow of flows) {
    if (flow.id === editingFlowId) continue
    for (const [index, agent] of flow.agents.entries()) {
      if (agent.sessions.some(session => usedSessions.has(session.session))) continue
      candidates.push({
        key: `${flow.id}:${index}`,
        flowName: flow.name,
        contact: {
          key: `contact-${crypto.randomUUID()}`,
          name: agent.name,
          role: agent.role ?? '',
          instructions: agent.instructions ?? '',
          sessions: agent.sessions.map(session => ({
            label: session.label ?? '',
            workspace: session.workspace,
            session: session.session,
          })),
        },
      })
    }
  }
  return candidates
}

export function sessionDraftFromChoice(choice: CatalogSessionChoice): SessionDraft {
  return {
    label: choice.title?.trim() && choice.title.trim() !== choice.id ? choice.title.trim() : '',
    workspace: choice.workspacePath,
    session: choice.id,
  }
}
