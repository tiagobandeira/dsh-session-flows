/** Ask the configured DSH model for a structurally valid flow proposal. */

const MAX_SESSIONS = 500
const MAX_AGENTS = 20

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ objective: string, sessions: Array<{ id: string, title?: string, workspace: string, workspaceTitle?: string }> }} request
 * @returns {Promise<{ flow: any, model: { provider: string, model: string } }>}
 */
export async function generateFlowProposal(ctx, request) {
  const objective = typeof request?.objective === 'string' ? request.objective.trim() : ''
  if (objective === '') throw aiError(400, 'objective-required')
  if (objective.length > 12_000) throw aiError(413, 'objective-too-long')
  const candidates = normalizeCandidates(request?.sessions)
  if (candidates.length === 0) throw aiError(400, 'sessions-required')

  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : undefined
  const defaultModel = typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : undefined
  if (llm === undefined || typeof llm.stream !== 'function' || defaultModel === undefined) {
    throw aiError(503, 'ai-unavailable')
  }
  const selection = defaultModel.currentSelection()
  if (!selection || typeof selection.provider !== 'string' || typeof selection.model !== 'string') {
    throw aiError(503, 'ai-unavailable')
  }

  const sessionText = candidates
    .map(candidate => [
      `- sessionId: ${candidate.id}`,
      `  title: ${candidate.title}`,
      `  workspace: ${candidate.workspaceTitle || candidate.workspace}`,
      `  path: ${candidate.workspace}`,
    ].join('\n'))
    .join('\n')

  const prompt = [
    'Objetivo do fluxo informado pelo usuário:',
    objective,
    '',
    'Sessões DSH existentes que você pode escolher (use somente estes sessionId):',
    sessionText,
    '',
    'Retorne SOMENTE um JSON válido, sem markdown, com este formato:',
    '{"name":"...","instructions":"...","agents":[{"name":"...","role":"...","instructions":"...","sessions":[{"session":"sessionId","label":"apelido curto"}]}]}',
    '',
    'Regras:',
    '- Crie contatos claros, com nomes únicos, papel curto e instruções/persona objetivas.',
    '- Escolha as sessões mais adequadas da lista. Não invente sessionId.',
    '- Use apenas sessões existentes; não crie sessões novas.',
    '- Cada contato precisa de pelo menos uma sessão; não repita a mesma sessão em contatos diferentes.',
    '- O fluxo precisa de pelo menos um contato.',
    '- O campo instructions do fluxo deve explicar o objetivo de trabalho compartilhado.',
    '- Escreva nomes e instruções no mesmo idioma do objetivo do usuário.',
  ].join('\n')

  async function run(provider) {
    let text = ''
    let failure = null
    try {
      const stream = llm.stream({
        provider,
        model: selection.model,
        ...(typeof selection.reasoningEffort === 'string' ? { reasoningEffort: selection.reasoningEffort } : {}),
        system: 'Você é um arquiteto de fluxos de trabalho do DeepSeek Harness. Siga o schema e responda apenas com JSON.',
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
        maxTokens: 6_000,
        signal: AbortSignal.timeout(90_000),
      })
      for await (const chunk of stream) {
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') {
          text += chunk.text
        } else if (chunk?.type === 'finish') {
          if (chunk.reason?.kind === 'error') {
            failure = chunk.reason.failure?.message ?? 'LLM error'
          } else if (chunk.reason?.kind === 'aborted') {
            failure = 'LLM request aborted'
          }
        }
      }
    } catch (error) {
      return { text, failure, error }
    }
    return { text, failure, error: null }
  }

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
  let attempt = await run(selection.provider)
  let usedProvider = selection.provider
  const firstFailure = attempt.error instanceof Error ? attempt.error.message : attempt.failure
  if (
    (attempt.error !== null || attempt.failure !== null)
    && canFallbackToAccount
    && /no api key|api key|credentials|unauthorized|401/i.test(String(firstFailure ?? ''))
  ) {
    ctx.logger?.warn?.(
      `session-flows: AI provider "${selection.provider}" is unavailable; retrying with the signed-in "deepseek-account" route`,
    )
    attempt = await run('deepseek-account')
    usedProvider = 'deepseek-account'
  }
  if (attempt.error !== null) {
    ctx.logger?.error?.(
      `session-flows: AI flow generation failed: ${attempt.error instanceof Error ? attempt.error.stack ?? attempt.error.message : String(attempt.error)}`,
    )
    const wrapped = aiError(502, 'ai-generation-failed')
    wrapped.cause = attempt.error
    throw wrapped
  }
  if (attempt.failure !== null) {
    ctx.logger?.error?.(`session-flows: AI flow generation returned "${attempt.failure}"`)
    const wrapped = aiError(502, 'ai-generation-failed')
    wrapped.cause = new Error(attempt.failure)
    throw wrapped
  }

  const proposal = parseProposal(attempt.text)
  const flow = validateProposal(proposal, candidates, ctx)
  return { flow, model: { provider: usedProvider, model: selection.model } }
}

function normalizeCandidates(input) {
  if (!Array.isArray(input)) return []
  const seen = new Set()
  const candidates = []
  for (const item of input) {
    if (candidates.length >= MAX_SESSIONS) break
    if (item === null || typeof item !== 'object') continue
    const id = typeof item.id === 'string' ? item.id.trim() : ''
    const workspace = typeof item.workspace === 'string' ? item.workspace.trim() : ''
    if (id === '' || workspace === '' || seen.has(id)) continue
    seen.add(id)
    candidates.push({
      id,
      title: typeof item.title === 'string' && item.title.trim() !== '' ? item.title.trim() : id,
      workspace,
      workspaceTitle: typeof item.workspaceTitle === 'string' ? item.workspaceTitle.trim() : '',
    })
  }
  return candidates
}

export function parseProposal(raw) {
  const trimmed = typeof raw === 'string' ? raw.trim() : ''
  if (trimmed === '') throw aiError(422, 'ai-invalid-proposal')
  let cleaned = trimmed
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(cleaned)
  if (fenced !== null) cleaned = fenced[1].trim()
  if (!cleaned.startsWith('{')) {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start === -1 || end <= start) throw aiError(422, 'ai-invalid-proposal')
    cleaned = cleaned.slice(start, end + 1)
  }
  try {
    return JSON.parse(cleaned)
  } catch {
    throw aiError(422, 'ai-invalid-proposal')
  }
}

export function validateProposal(value, candidates, ctx) {
  const parsed = value !== null && typeof value === 'object' && value.flow !== undefined ? value.flow : value
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw aiError(422, 'ai-invalid-proposal')
  }
  const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
  const instructions = typeof parsed.instructions === 'string' ? parsed.instructions : ''
  if (name === '' || !Array.isArray(parsed.agents) || parsed.agents.length === 0) {
    throw aiError(422, 'ai-invalid-proposal')
  }
  if (parsed.agents.length > MAX_AGENTS) throw aiError(422, 'ai-invalid-proposal')

  const byId = new Map(candidates.map(candidate => [candidate.id, candidate]))
  const names = new Set()
  const usedSessions = new Set()
  const agents = []
  for (const rawAgent of parsed.agents) {
    if (rawAgent === null || typeof rawAgent !== 'object' || Array.isArray(rawAgent)) {
      throw aiError(422, 'ai-invalid-proposal')
    }
    const agentName = typeof rawAgent.name === 'string' ? rawAgent.name.trim() : ''
    if (agentName === '') throw aiError(422, 'ai-invalid-proposal')
    const folded = agentName.toLocaleLowerCase()
    if (names.has(folded)) throw aiError(422, 'ai-invalid-proposal')
    names.add(folded)

    const rawSessions = Array.isArray(rawAgent.sessions) ? rawAgent.sessions : []
    const sessions = []
    for (const rawSession of rawSessions) {
      const sessionId = typeof rawSession === 'string'
        ? rawSession.trim()
        : typeof rawSession?.session === 'string'
          ? rawSession.session.trim()
          : ''
      const candidate = byId.get(sessionId)
      if (candidate === undefined) {
        ctx.logger?.warn?.(`session-flows: AI proposed unknown Session "${sessionId}"; ignoring it`)
        continue
      }
      if (usedSessions.has(sessionId)) {
        ctx.logger?.warn?.(`session-flows: AI proposed Session "${sessionId}" twice; ignoring the duplicate`)
        continue
      }
      usedSessions.add(sessionId)
      const label = typeof rawSession === 'object' && typeof rawSession?.label === 'string'
        ? rawSession.label.trim()
        : candidate.title
      sessions.push({
        label,
        workspace: candidate.workspace,
        session: sessionId,
      })
    }
    if (sessions.length === 0) throw aiError(422, 'ai-invalid-proposal')
    agents.push({
      name: agentName,
      role: typeof rawAgent.role === 'string' ? rawAgent.role.trim() : '',
      instructions: typeof rawAgent.instructions === 'string' ? rawAgent.instructions : '',
      sessions,
    })
  }
  return { name, instructions, agents }
}

function aiError(status, code) {
  const error = new Error(code)
  error.status = status
  error.code = code
  return error
}
