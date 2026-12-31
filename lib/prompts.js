/** Generate and maintain each live Agent's additive session-flow prompt section. */

import { loadFlows } from './flows.js'
import { collectFlowMemberships } from './bindings.js'

const SECTION_NAME = 'session-flows:workflow'
const SECTION_ORDER = 400
const REPLACEMENT = 'As instruções do fluxo entre sessões foram atualizadas.'
const RETIREMENT = 'As instruções do fluxo entre sessões não se aplicam mais a esta sessão.'

/**
 * Build the additive prompt text for one participant. Other participants'
 * agent-specific instructions are deliberately not disclosed.
 *
 * @param {{ name: string, instructions: string, agents: Array<any> }} flow
 * @param {{ name: string, role: string, instructions: string }} agent
 * @returns {string}
 */
export function generateAgentPrompt(flow, agent) {
  const lines = [`Você participa do fluxo de trabalho "${flow.name}" como "${agent.name}".`]
  lines.push(
    '',
    'Mensagens recebidas pelo fluxo chegam como mensagens de usuário com o cabeçalho `[Fluxo "..." — de "..." para "..."]`. Respostas chegam com `[Fluxo "..." — resposta de "..." para "..."]`. Responda de forma objetiva.',
    '',
    'Você pode pedir informações, revisão ou artefatos a outro participante sempre que precisar, sem esperar que o usuário mencione o destino. Use `session_flow_ask` quando precisar de uma resposta e `session_flow_send` para um envio sem resposta automática. Não peça ao usuário para intermediar uma conversa que você pode fazer com as ferramentas. Redija a mensagem de forma técnica e autocontida a partir da intenção do usuário; não copie o texto bruto do usuário nem carregue o histórico de outra sessão.',
    '',
    'Depois de enviar um pedido, siga com o que não depende da resposta; a resposta chegará depois como uma nova mensagem de fluxo. Se receber um pedido de outro participante, responda de forma objetiva e autocontida.',
    '',
    'Para pedir que outro participante execute uma ação que possa alterar arquivos ou o estado do workspace dele, use `session_flow_action`. Essa ferramenta pede confirmação explícita ao usuário antes de enviar; a sessão de destino ainda pode pedir aprovação própria no DSH. Não use `session_flow_ask` nem `session_flow_send` para pedidos de ação/mutação.',
    '',
    'Quando precisar da resposta de outro participante para montar a sua própria resposta (por exemplo, consultar C antes de responder a A), use `wait: true` em `session_flow_ask` ou `session_flow_action`. Isso mantém o seu turno aberto e devolve a resposta para você formatar o retorno final. Sem `wait`, a resposta chega depois e o seu turno pode terminar antes, encerrando a resposta que o outro espera.',
    '',
    'Use `session_flow_status` para publicar um status curto e humano (até 280 caracteres) no painel de acompanhamento (Grupo) do fluxo ao iniciar uma tarefa, mudar de etapa, bloquear, passar trabalho ou concluir. Esse status é para a pessoa acompanhar; não é uma resposta a outro agente.',
  )

  const role = typeof agent.role === 'string' ? agent.role.trim() : ''
  if (role !== '') lines.push('', `Seu papel: ${role}`)

  const ownInstructions = typeof agent.instructions === 'string' ? agent.instructions.trim() : ''
  if (ownInstructions !== '') {
    lines.push('', 'Instruções específicas deste agente:', ownInstructions)
  }

  const peers = flow.agents.filter(peer => peer.name !== agent.name)
  if (peers.length > 0) {
    lines.push('', 'Outros participantes do fluxo:')
    for (const peer of peers) {
      const peerRole = typeof peer.role === 'string' ? peer.role.trim() : ''
      lines.push(peerRole === '' ? `- ${peer.name}` : `- ${peer.name}: ${peerRole}`)
      if (peer.sessions.length > 1) {
        const labels = peer.sessions.map(session => (
          typeof session.label === 'string' && session.label.trim() !== ''
            ? session.label.trim()
            : session.session
        ))
        lines.push(`  Sessões: ${labels.map(label => `"${label}"`).join(', ')}`)
      }
    }
  }

  const extra = typeof flow.instructions === 'string' ? flow.instructions.trim() : ''
  if (extra !== '') lines.push('', 'Instruções extras do fluxo:', extra)

  return lines.join('\n').trim()
}

/**
 * Keep one prompt section per live Agent in sync with the flow folder. The
 * section is registered on the Agent's own context, so it never reaches an
 * unrelated Session and never replaces the base prompt.
 *
 * @param {{
 *   ctx: import('@deepseek-ai/cordis').Context,
 *   flowsDirectory: string,
 *   activeFlow?: { get(sessionId: string): string | null },
 * }} options
 * @returns {{ sync(extraAgents?: any[]): Promise<void>, remove(agent: any): void, dispose(): void }}
 */
export function createFlowPromptManager({ ctx, flowsDirectory, activeFlow }) {
  /** @type {Map<string, { dispose: () => void }>} */
  const entries = new Map()
  /** @type {Map<string, Array<{ flow: any, agent: any, session: any }>>} */
  const membershipsById = new Map()
  let queue = Promise.resolve()
  let disposed = false

  function log(error, action) {
    ctx.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  function promptFor(id) {
    const memberships = membershipsById.get(id)
    if (memberships === undefined || memberships.length === 0) return ''
    const activeId = activeFlow?.get(id) ?? null
    const membership = memberships.find(item => item.flow.id === activeId) ?? memberships[0]
    return generateAgentPrompt(membership.flow, membership.agent)
  }

  async function runSync(extraAgents = []) {
    if (disposed) return

    const loaded = await loadFlows(flowsDirectory)
    const memberships = collectFlowMemberships(loaded, ctx.workspaceRegistry)
    const live = new Map(ctx.agents.list().map(agent => [agent.id, agent]))
    for (const agent of extraAgents) live.set(agent.id, agent)

    for (const [id, entry] of entries) {
      if (live.has(id) && memberships.has(id)) continue
      try {
        entry.dispose()
      } catch (error) {
        log(error, `dispose the prompt section of "${id}"`)
      }
      entries.delete(id)
      membershipsById.delete(id)
    }

    for (const [id, agent] of live) {
      const sessionMemberships = memberships.get(id)
      if (sessionMemberships === undefined) continue
      membershipsById.set(id, sessionMemberships)

      const existing = entries.get(id)
      if (existing !== undefined) continue

      let dispose
      try {
        dispose = agent.ctx.systemPrompt.section({
          name: SECTION_NAME,
          order: SECTION_ORDER,
          text: () => promptFor(id),
          interpolate: false,
          replacement: REPLACEMENT,
          retirement: RETIREMENT,
        })
      } catch (error) {
        log(error, `register the prompt section of "${id}"`)
        continue
      }

      if (disposed) {
        try {
          dispose()
        } catch (error) {
          log(error, `dispose a late prompt section of "${id}"`)
        }
        continue
      }
      entries.set(id, { dispose })
    }
  }

  function sync(extraAgents = []) {
    const run = queue
      .then(() => runSync(extraAgents))
      .catch(error => log(error, 'synchronize prompt sections'))
    queue = run.then(() => undefined, () => undefined)
    return run
  }

  function remove(agent) {
    const entry = entries.get(agent.id)
    if (entry === undefined) return
    entries.delete(agent.id)
    membershipsById.delete(agent.id)
    try {
      entry.dispose()
    } catch (error) {
      log(error, `dispose the prompt section of "${agent.id}"`)
    }
  }

  function dispose() {
    disposed = true
    for (const entry of entries.values()) {
      try {
        entry.dispose()
      } catch (error) {
        log(error, 'dispose prompt sections')
      }
    }
    entries.clear()
    membershipsById.clear()
  }

  return { sync, remove, dispose }
}
