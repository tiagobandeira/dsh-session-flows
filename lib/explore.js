/** On-demand exploration of recent DSH sessions plus durable generation suggestions. */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parseProposal, validateProposal } from './ai-flow.js'
import { contentText } from './conversation.js'
import { parseFlowMessage } from './flow-messages.js'
import { workspaceDirectory } from './workspace.js'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'explore.json'
const MAX_SUGGESTIONS = 30
const MAX_CANDIDATES = 30
const MIN_SESSIONS = 3
const DAY = 86_400_000

/**
 * Persist generated flow suggestions. A suggestion is never a saved flow and
 * never touches a Session.
 *
 * @param {{ flowsDirectory: string, ctx?: any }} options
 */
export function createExploreStore({ flowsDirectory, ctx }) {
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  /** @type {Array<any>} */
  let suggestions = []
  let writes = Promise.resolve()

  const ready = load()

  function log(error, action) {
    ctx?.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  async function load() {
    try {
      await mkdir(directory, { recursive: true })
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      const items = Array.isArray(parsed?.suggestions) ? parsed.suggestions : []
      const seen = new Set()
      suggestions = []
      for (const item of items) {
        if (item === null || typeof item !== 'object' || typeof item.id !== 'string' || item.id === '') continue
        if (seen.has(item.id)) continue
        seen.add(item.id)
        suggestions.push(item)
      }
      suggestions.sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
      suggestions = suggestions.slice(0, MAX_SUGGESTIONS)
    } catch (error) {
      if (error?.code !== 'ENOENT') log(error, 'load the exploration suggestions')
      suggestions = []
    }
  }

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = path.join(directory, `.${STATE_FILE}.${randomUUID()}.tmp`)
    await writeFile(temporary, `${JSON.stringify({ version: 1, suggestions }, null, 2)}\n`, 'utf8')
    await rename(temporary, file)
    await rm(temporary, { force: true }).catch(() => {})
  }

  async function list() {
    await ready
    return suggestions.map(suggestion => ({ ...suggestion }))
  }

  async function add(input) {
    await ready
    const run = writes.then(async () => {
      const suggestion = {
        ...input,
        id: typeof input.id === 'string' && input.id !== '' ? input.id : `explore-${randomUUID()}`,
        createdAt: Number.isFinite(input.createdAt) ? input.createdAt : Date.now(),
      }
      const previous = suggestions
      suggestions = [suggestion, ...suggestions.filter(item => item.id !== suggestion.id)]
        .sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
        .slice(0, MAX_SUGGESTIONS)
      try {
        await persist()
      } catch (error) {
        suggestions = previous
        log(error, 'save the exploration suggestion')
        throw exploreError(
          Number.isInteger(error?.status) ? error.status : 500,
          typeof error?.code === 'string' ? error.code : 'explore-store-failed',
        )
      }
      return { ...suggestion }
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  async function discard(id) {
    await ready
    const suggestionId = typeof id === 'string' ? id.trim() : ''
    if (suggestionId === '') throw exploreError(400, 'suggestion-id-required')
    const run = writes.then(async () => {
      const previous = suggestions
      suggestions = suggestions.filter(item => item.id !== suggestionId)
      if (suggestions.length === previous.length) throw exploreError(404, 'suggestion-not-found')
      try {
        await persist()
      } catch (error) {
        suggestions = previous
        log(error, 'discard the exploration suggestion')
        throw exploreError(
          Number.isInteger(error?.status) ? error.status : 500,
          typeof error?.code === 'string' ? error.code : 'explore-store-failed',
        )
      }
      return { discarded: true, id: suggestionId }
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  return { list, add, discard, ready }
}

/**
 * Analyze recent workspace sessions and ask the configured model for one workflow
 * suggestion. This function only reads Sessions; it never creates, edits, or
 * resumes an Agent.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ signal?: AbortSignal, onStage?: (stage: string) => void }} [options]
 * @returns {Promise<any>}
 */
export async function generateExploreSuggestion(ctx, options = {}) {
  const signal = options.signal
  const onStage = (stage) => {
    try {
      options.onStage?.(stage)
    } catch {
      // A progress observer must never fail the analysis.
    }
  }

  onStage('reading')
  const candidates = await gatherCandidates(ctx, signal)
  if (candidates.length < MIN_SESSIONS) throw exploreError(422, 'explore-too-few-sessions')

  onStage('understanding')
  await readCandidatePrompts(ctx, candidates, signal)

  onStage('finding')
  const answer = await askForSuggestion(ctx, candidates, signal)
  if (answer.nullSuggestion) throw exploreError(422, 'explore-no-theme')

  onStage('selecting')
  const flow = validateProposal(answer.suggestion, candidates, ctx)
  if (flow.agents.length < 2 || flow.agents.length > 5) throw exploreError(422, 'explore-invalid-proposal')
  if (flow.agents.some(agent => agent.sessions.length !== 1)) {
    throw exploreError(422, 'explore-invalid-proposal')
  }
  const usedIds = [...new Set(flow.agents.flatMap(agent => agent.sessions.map(session => session.session)))]
  if (usedIds.length < 2) throw exploreError(422, 'explore-no-theme')

  onStage('building')
  const theme = clippedText(answer.theme, 160)
  const description = clippedText(answer.description, 1_000)
  const result = clippedText(answer.result, 1_000)
  if (theme === '' || description === '' || result === '') throw exploreError(422, 'explore-invalid-proposal')

  const byId = new Map(candidates.map(candidate => [candidate.id, candidate]))
  const now = Date.now()
  const usedCandidates = usedIds.map(id => byId.get(id)).filter(Boolean)
  const activityAt = Math.max(...usedCandidates.map(candidate => candidate.updatedAt))
  const oldest = Math.min(...usedCandidates.map(candidate => candidate.updatedAt))
  const days = Math.max(0, Math.ceil((now - oldest) / DAY))
  const workspaces = [...new Set(usedCandidates.map(candidate => candidate.workspaceTitle).filter(Boolean))]
  const period = days <= 1 ? 'nas últimas 24 horas' : `nos últimos ${days} dias`
  const evidence = `Tema "${theme}" em ${usedIds.length} ${usedIds.length === 1 ? 'sessão' : 'sessões'} de ${formatList(workspaces)} ${period}.`

  const agents = flow.agents.map(agent => ({
    ...agent,
    sessions: agent.sessions.map((session) => {
      const candidate = byId.get(session.session)
      return {
        ...session,
        title: candidate?.title ?? session.session,
        workspaceTitle: candidate?.workspaceTitle ?? '',
      }
    }),
  }))

  onStage('validating')
  return {
    name: flow.name,
    theme,
    evidence,
    description,
    result,
    instructions: flow.instructions,
    agents,
    activityAt,
    sessionCount: usedIds.length,
    workspaceTitles: workspaces,
    provider: answer.provider,
    model: answer.model,
  }
}

/**
 * Collect live/prepared sessions from registered workspaces, newest first.
 */
async function gatherCandidates(ctx, signal) {
  const workspaces = ctx.workspaceRegistry.list()
  const bySession = new Map()
  for (const workspace of workspaces) {
    const directory = workspaceDirectory(ctx.workspaceRegistry, workspace)
    for (const sessionId of workspace.sessionIds) {
      bySession.set(sessionId, {
        id: sessionId,
        workspace: directory ?? '',
        workspaceTitle: workspace.title || directory || '',
        title: null,
        updatedAt: 0,
        prompts: [],
      })
    }
  }
  if (bySession.size === 0) return []

  let listed
  try {
    listed = await ctx.sessionController.list({}, signal)
  } catch (error) {
    if (signal?.aborted) throw error
    throw exploreError(502, 'explore-scan-failed')
  }
  const items = Array.isArray(listed?.items) ? listed.items : []
  const candidates = []
  for (const item of items) {
    if (item === null || typeof item !== 'object' || typeof item.sessionId !== 'string') continue
    const candidate = bySession.get(item.sessionId)
    if (candidate === undefined) continue
    if (item.blank === true) continue
    candidate.updatedAt = Number.isFinite(item.updatedAt) ? item.updatedAt : 0
    candidates.push(candidate)
  }
  candidates.sort((left, right) => right.updatedAt - left.updatedAt)
  const selected = candidates.slice(0, MAX_CANDIDATES)
  if (selected.length === 0) return selected

  const titleSignal = signal === undefined
    ? AbortSignal.timeout(6_000)
    : AbortSignal.any([signal, AbortSignal.timeout(6_000)])
  try {
    const titles = await ctx.sessionQuery.readTitleSnapshots(selected.map(candidate => candidate.id), titleSignal)
    for (const result of titles ?? []) {
      if (result?.status !== 'fulfilled') continue
      const title = result.value?.title?.title
      if (typeof title === 'string' && title.trim() !== '') {
        const candidate = selected.find(item => item.id === result.sessionId)
        if (candidate !== undefined) candidate.title = title.trim()
      }
    }
  } catch (error) {
    if (signal?.aborted) throw error
    // Titles are helpful context, not a reason to fail the scan.
  }
  for (const candidate of selected) {
    if (candidate.title === null) candidate.title = candidate.id
  }
  return selected
}

async function readCandidatePrompts(ctx, candidates, signal) {
  for (const candidate of candidates) {
    try {
      const page = await ctx.sessionController.events({
        address: { kind: 'session', sessionId: candidate.id },
        maxMessages: 16,
      }, signal)
      const prompts = []
      for (const record of page?.records ?? []) {
        const event = record?.type === 'event' ? record.event : record
        if (event === null || typeof event !== 'object') continue
        if (event.type !== 'user/message') continue
        if (event.data?.source?.kind !== 'user') continue
        const text = contentText(event.data?.content)
        if (text === '') continue
        if (parseFlowMessage(text) !== null) continue
        prompts.push(text)
      }
      candidate.prompts = prompts.slice(-3).map(text => clippedText(text, 900))
    } catch (error) {
      if (signal?.aborted) throw error
      candidate.prompts = []
    }
  }
}

async function askForSuggestion(ctx, candidates, signal) {
  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : undefined
  const defaultModel = typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : undefined
  if (llm === undefined || typeof llm.stream !== 'function' || defaultModel === undefined) {
    throw exploreError(503, 'ai-unavailable')
  }
  const selection = defaultModel.currentSelection()
  if (!selection || typeof selection.provider !== 'string' || typeof selection.model !== 'string') {
    throw exploreError(503, 'ai-unavailable')
  }

  const now = Date.now()
  const sessionText = candidates.map(candidate => [
    `- sessionId: ${candidate.id}`,
    `  título: ${candidate.title}`,
    `  workspace: ${candidate.workspaceTitle}`,
    `  última atividade: ${new Date(candidate.updatedAt).toISOString()} (${relativeAge(candidate.updatedAt, now)})`,
    ...(candidate.prompts.length === 0
      ? ['  prompts recentes do usuário: (sem mensagens recentes legíveis)']
      : [
        '  prompts recentes do usuário:',
        ...candidate.prompts.map(prompt => `    - ${prompt.replace(/\s+/g, ' ').trim()}`),
      ]),
  ].join('\n')).join('\n\n')

  const prompt = [
    'Você está analisando sessões recentes de um usuário do DeepSeek Harness para sugerir UM fluxo de trabalho que já se repita no trabalho dele.',
    '',
    'Sessões recentes (use SOMENTE estes sessionId; não invente sessões):',
    sessionText,
    '',
    'Tarefa:',
    '- Identifique um tema que apareça em pelo menos duas sessões (pode ser uma ideia antiga retomada ou trabalho em workspaces diferentes).',
    '- Escolha de 2 a 5 contatos e uma sessão real para cada contato; não repita a mesma sessão; use apenas sessionId da lista.',
    '- Proponha um nome curto, uma descrição objetiva, um resultado esperado, instruções compartilhadas e o papel/instruções de cada contato.',
    '- Se não houver um tema que se repita em pelo menos duas sessões, retorne {"suggestion":null}.',
    '- Escreva em português (ou no idioma predominante das sessões).',
    '',
    'Retorne SOMENTE JSON válido, sem markdown, neste formato:',
    '{"suggestion":{"theme":"...","description":"...","result":"...","flow":{"name":"...","instructions":"...","agents":[{"name":"...","role":"...","instructions":"...","sessions":[{"session":"sessionId","label":"apelido curto"}]}]}}}',
  ].join('\n')

  function run(provider) {
    let text = ''
    let failure = null
    let error = null
    const runSignal = signal ?? AbortSignal.timeout(120_000)
    try {
      const stream = llm.stream({
        provider,
        model: selection.model,
        ...(typeof selection.reasoningEffort === 'string' ? { reasoningEffort: selection.reasoningEffort } : {}),
        system: 'Você é um arquiteto de fluxos de trabalho do DeepSeek Harness. Analise as sessões e responda apenas com o JSON pedido.',
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
        maxTokens: 8_000,
        signal: runSignal,
      })
      // The caller loop intentionally stays synchronous; Stream consumption is
      // awaited below by the outer try/finally in runAsync.
      return { stream, done: false, text, failure, error }
    } catch (caught) {
      error = caught
      return { stream: null, done: true, text, failure, error }
    }
  }

  async function runAsync(provider) {
    let text = ''
    let failure = null
    try {
      const started = run(provider)
      if (started.stream === null) {
        return { text, failure: started.failure, error: started.error }
      }
      for await (const chunk of started.stream) {
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
        else if (chunk?.type === 'finish') {
          if (chunk.reason?.kind === 'error') failure = chunk.reason.failure?.message ?? 'LLM error'
          else if (chunk.reason?.kind === 'aborted') failure = 'LLM request aborted'
        }
      }
    } catch (error) {
      return { text, failure, error }
    }
    return { text, failure, error: null }
  }

  if (signal?.aborted) throw exploreError(499, 'explore-cancelled')
  let providerIds = []
  if (typeof llm.listProviders === 'function') {
    try {
      const providers = await llm.listProviders()
      if (Array.isArray(providers)) providerIds = providers.map(provider => provider?.id).filter(Boolean)
    } catch {
      providerIds = []
    }
  }
  const canFallbackToAccount = selection.provider !== 'deepseek-account' && providerIds.includes('deepseek-account')
  let attempt = await runAsync(selection.provider)
  let usedProvider = selection.provider
  const firstFailure = attempt.error instanceof Error ? attempt.error.message : attempt.failure
  if (
    signal?.aborted !== true
    && (attempt.error !== null || attempt.failure !== null)
    && canFallbackToAccount
    && /no api key|api key|credentials|unauthorized|401/i.test(String(firstFailure ?? ''))
  ) {
    ctx.logger?.warn?.(
      `session-flows: AI provider "${selection.provider}" is unavailable; retrying with the signed-in "deepseek-account" route`,
    )
    attempt = await runAsync('deepseek-account')
    usedProvider = 'deepseek-account'
  }
  if (signal?.aborted) throw exploreError(499, 'explore-cancelled')
  if (attempt.error !== null) {
    ctx.logger?.error?.(
      `session-flows: AI exploration failed: ${attempt.error instanceof Error ? attempt.error.stack ?? attempt.error.message : String(attempt.error)}`,
    )
    const wrapped = exploreError(502, 'ai-generation-failed')
    wrapped.cause = attempt.error
    throw wrapped
  }
  if (attempt.failure !== null) {
    ctx.logger?.error?.(`session-flows: AI exploration returned "${attempt.failure}"`)
    const wrapped = exploreError(502, 'ai-generation-failed')
    wrapped.cause = new Error(attempt.failure)
    throw wrapped
  }

  const parsed = parseProposal(attempt.text)
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw exploreError(422, 'explore-invalid-proposal')
  }
  if ("suggestion" in parsed && parsed.suggestion === null) {
    return { nullSuggestion: true, suggestion: null, theme: '', description: '', result: '', provider: usedProvider, model: selection.model }
  }
  if (!("suggestion" in parsed) || parsed.suggestion === null || typeof parsed.suggestion !== 'object' || Array.isArray(parsed.suggestion)) {
    throw exploreError(422, 'explore-invalid-proposal')
  }
  return {
    nullSuggestion: false,
    suggestion: parsed.suggestion,
    theme: typeof parsed.suggestion.theme === 'string' ? parsed.suggestion.theme : '',
    description: typeof parsed.suggestion.description === 'string' ? parsed.suggestion.description : '',
    result: typeof parsed.suggestion.result === 'string' ? parsed.suggestion.result : '',
    provider: usedProvider,
    model: selection.model,
  }
}

function relativeAge(timestamp, now) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 'data desconhecida'
  const days = Math.floor(Math.max(0, now - timestamp) / DAY)
  if (days === 0) return 'hoje'
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}

function formatList(items) {
  if (items.length === 0) return 'workspaces recentes'
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} e ${items[1]}`
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

function clippedText(value, max) {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  return text.length > max ? text.slice(0, max) : text
}

function exploreError(status, code) {
  const error = new Error(code)
  error.status = status
  error.code = code
  return error
}
