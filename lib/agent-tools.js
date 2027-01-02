/** Register the flow-scoped ask/send tools on each live participant Agent. */

import { collectFlowMemberships } from './bindings.js'
import { loadFlows } from './flows.js'
import {
  enqueueFlowMessage,
  flowParticipantLabel,
  MAX_MESSAGE_LENGTH,
} from './flow-messages.js'
import { findFlowTarget, resolveFlowParticipant } from './targets.js'

export const ASK_TOOL = 'session_flow_ask'
export const SEND_TOOL = 'session_flow_send'
export const ACTION_TOOL = 'session_flow_action'
export const STATUS_TOOL = 'session_flow_status'

const ASK_DESCRIPTION = [
  'Envia uma pergunta ou um pedido que precisa de resposta a outro participante do fluxo e recebe a resposta de forma assíncrona.',
  'A mensagem entra na fila do próximo turno do destino, sem interromper o turno atual.',
  'Use autonomamente sempre que precisar de uma resposta, verificação, alinhamento ou resultado do outro agente, sem esperar que o usuário faça a ponte.',
  'Sem wait, a resposta chega depois como uma nova mensagem de fluxo e esta ferramenta retorna apenas o aceite do envio.',
  'Use wait:true quando precisar da resposta antes de continuar o seu próprio turno; a ferramenta aguarda e devolve a resposta no mesmo turno.',
].join(' ')

const SEND_DESCRIPTION = [
  'Envia uma instrução ou um aviso unidirecional a outro participante do fluxo.',
  'A mensagem entra na fila do próximo turno do destino, sem interromper o turno atual.',
  'Use autonomamente quando não precisar de resposta automática; se precisar de resposta ou resultado, use session_flow_ask.',
].join(' ')

const ACTION_DESCRIPTION = [
  'Solicita que outro participante execute uma ação que pode alterar arquivos ou o estado do workspace dele.',
  'Antes de enviar, pede ao usuário uma confirmação explícita no painel de Fluxos; a sessão de destino ainda pode pedir aprovação própria no DSH.',
  'Use somente para pedidos de ação/mutação; para informação use session_flow_ask e para aviso use session_flow_send.',
  'Sem wait, a resposta chega depois como uma nova mensagem de fluxo e esta ferramenta retorna apenas o aceite do envio.',
  'Use wait:true quando precisar do resultado da ação antes de continuar o seu próprio turno.',
].join(' ')

const MESSAGE_DESCRIPTION = [
  'Mensagem técnica, curta e autocontida, escrita a partir da intenção do usuário, com o contexto relevante, restrições e resultado esperado.',
  'Não copie o texto bruto do usuário nem inclua o histórico de outra sessão.',
].join(' ')

const STATUS_DESCRIPTION = [
  'Publica um status curto e humano no painel de acompanhamento (Grupo) do fluxo.',
  'Use no início de uma tarefa, ao mudar de etapa, ao bloquear, ao passar o trabalho e ao concluir.',
  'O status é para a pessoa acompanhar; não é uma resposta a outro agente e não substitui session_flow_ask.',
].join(' ')

const PARAMETERS = {
  type: 'object',
  properties: {
    to: {
      type: 'string',
      description: 'Nome exato do agente/contato de destino entre os participantes listados no seu prompt.',
    },
    session: {
      type: 'string',
      description: 'Rótulo (ou ID) da sessão de destino quando o agente tiver mais de uma; obrigatório nesse caso. Use os rótulos listados no seu prompt.',
    },
    message: {
      type: 'string',
      description: MESSAGE_DESCRIPTION,
    },
    wait: {
      type: 'boolean',
      description: 'Use true somente quando precisar da resposta antes de continuar o seu próprio turno; a ferramenta aguarda a resposta do destino. O padrão é assíncrono.',
    },
  },
  required: ['to', 'message'],
  additionalProperties: false,
}

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    accepted: { type: 'boolean' },
    requestId: { type: 'string' },
    target: { type: 'string' },
    answer: { type: 'string' },
  },
  required: ['accepted', 'requestId', 'target'],
  additionalProperties: false,
}

const ACTION_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    accepted: { type: 'boolean' },
    denied: { type: 'boolean' },
    reason: { type: 'string' },
    requestId: { type: 'string' },
    target: { type: 'string' },
    answer: { type: 'string' },
  },
  required: ['accepted'],
  additionalProperties: false,
}

const STATUS_PARAMETERS = {
  type: 'object',
  properties: {
    text: {
      type: 'string',
      description: 'Status curto, em linguagem humana, por exemplo "Implementando o formulário de contato".',
    },
  },
  required: ['text'],
  additionalProperties: false,
}

const STATUS_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    accepted: { type: 'boolean' },
    activityId: { type: 'string' },
  },
  required: ['accepted'],
  additionalProperties: false,
}

/**
 * @param {{
 *   ctx: import('@deepseek-ai/cordis').Context,
 *   flowsDirectory: string,
 *   requestTracker: any,
 *   notifications?: any,
 *   actionApprovals?: { request(record: any, signal?: AbortSignal): Promise<{ approved: boolean, reason: string }> },
 *   activity?: { record(input: any): Promise<any> },
 *   activeFlow?: { get(sessionId: string): string | null, set(sessionId: string, flowId: string): boolean },
 * }} options
 * @returns {{ sync(extraAgents?: any[]): Promise<void>, remove(agent: any): void, dispose(): void }}
 */
export function createFlowToolManager({ ctx, flowsDirectory, requestTracker, notifications, actionApprovals, activity, activeFlow }) {
  /** @type {Map<string, { dispose: () => void }>} */
  const entries = new Map()
  let queue = Promise.resolve()
  let disposed = false

  function log(error, action) {
    ctx.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  function validationError(message) {
    const error = new Error(message)
    error.name = 'FlowToolError'
    return error
  }

  function validateArgs(args) {
    if (args === null || typeof args !== 'object' || Array.isArray(args)) {
      throw validationError('Use um objeto com os campos "to", "message" e, se necessário, "session".')
    }
    for (const key of Object.keys(args)) {
      if (key !== 'to' && key !== 'session' && key !== 'message' && key !== 'wait') {
        throw validationError(`Campo desconhecido: "${key}".`)
      }
    }
    const to = typeof args.to === 'string' ? args.to.trim() : ''
    const session = typeof args.session === 'string' ? args.session.trim() : ''
    const message = typeof args.message === 'string' ? args.message.trim() : ''
    if (args.wait !== undefined && typeof args.wait !== 'boolean') {
      throw validationError('O campo "wait" precisa ser booleano.')
    }
    if (to === '') throw validationError('Informe o agente/contato de destino em "to".')
    if (message === '') throw validationError('A mensagem não pode ficar vazia.')
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw validationError(`A mensagem excede ${MAX_MESSAGE_LENGTH} caracteres.`)
    }
    return { to, session, message, wait: args.wait === true }
  }

  async function resolveSource(agent) {
    if (agent === undefined || typeof agent.id !== 'string') {
      throw validationError('A ferramenta de fluxo precisa de uma sessão chamadora.')
    }
    const loaded = await loadFlows(flowsDirectory)
    const memberships = collectFlowMemberships(loaded, ctx.workspaceRegistry).get(agent.id)
    if (memberships === undefined || memberships.length === 0) {
      throw validationError('Esta sessão não participa de um fluxo disponível.')
    }
    const activeId = activeFlow?.get(agent.id) ?? null
    const source = memberships.find(item => item.flow.id === activeId) ?? memberships[0]
    return { source, loaded }
  }

  async function resolveCall(args, agent) {
    const { source, loaded } = await resolveSource(agent)
    const target = resolveFlowParticipant(source.flow, args.to, args.session === '' ? undefined : args.session)
    if (!target.ok) {
      if (target.code === 'target-agent-not-found') {
        throw validationError(`Agente de destino não encontrado. Participantes: ${(target.choices ?? []).join(', ')}.`)
      }
      if (target.code === 'target-session-required') {
        throw validationError(`O agente "${args.to}" tem mais de uma sessão. Informe "session" com um destes rótulos: ${(target.choices ?? []).join('; ')}.`)
      }
      if (target.code === 'target-session-not-found') {
        throw validationError(`Sessão de destino não encontrada. Rótulos disponíveis: ${(target.choices ?? []).join('; ')}.`)
      }
      throw validationError('Destino de fluxo inválido.')
    }
    if (target.agent.name === source.agent.name) {
      throw validationError('Escolha outro participante do fluxo; o agente de destino não pode ser você mesmo.')
    }

    const resolved = findFlowTarget(
      loaded.flows,
      source.flow.id,
      target.session.session,
      ctx.workspaceRegistry,
    )
    if (!resolved.ok) {
      throw validationError('A sessão de destino não está disponível neste fluxo.')
    }
    return { source, target: resolved }
  }

  async function execute(args, exec, kind) {
    const { to, session, message, wait } = validateArgs(args)
    const { source, target } = await resolveCall({ to, session }, exec.agent)
    const flowName = source.flow.name
    const sourceLabel = flowParticipantLabel(source.agent.name, source.session)
    const targetLabel = flowParticipantLabel(target.agent.name, target.session)

    let requestId
    if (kind === 'action') {
      if (actionApprovals === undefined) {
        throw validationError('A confirmação de ação não está disponível neste Host.')
      }
      const approval = await actionApprovals.request({
        flowId: source.flow.id,
        flowName,
        sourceSessionId: source.session.session,
        sourceLabel,
        sourceAgentName: source.agent.name,
        sourceWorkspace: source.session.workspace,
        targetSessionId: target.session.session,
        targetLabel,
        targetAgentName: target.agent.name,
        targetWorkspace: target.session.workspace,
        text: message,
      }, exec.signal)
      if (!approval.approved) {
        try {
          await activity?.record({
            flowId: source.flow.id,
            flowName,
            kind: approval.reason === 'denied' ? 'action-denied' : 'action-cancelled',
            actor: sourceLabel,
            actorAgent: source.agent.name,
            target: targetLabel,
            targetAgent: target.agent.name,
            sourceSessionId: source.session.session,
            targetSessionId: target.session.session,
            text: message,
          })
        } catch (error) {
          log(error, 'record an action decision in the activity timeline')
        }
        return {
          accepted: false,
          denied: approval.reason === 'denied',
          reason: approval.reason,
          target: targetLabel,
        }
      }
    }

    activeFlow?.set(target.session.session, source.flow.id)

    if (kind === 'ask' || kind === 'action') {
      const result = await requestTracker.ask({
        sourceSessionId: source.session.session,
        targetSessionId: target.session.session,
        flowId: source.flow.id,
        flowName,
        sourceLabel,
        targetLabel,
        sourceAgentName: source.agent.name,
        targetAgentName: target.agent.name,
        activityKind: kind === 'action' ? 'action' : 'ask',
        text: message,
        wait: kind === 'ask' || kind === 'action' ? wait : undefined,
        signal: exec.signal,
      })
      requestId = result.requestId
      if (wait && result.answer !== undefined) {
        const answer = await result.answer
        return { accepted: true, requestId, target: targetLabel, answer }
      }
    } else {
      const result = await enqueueFlowMessage({
        sessionController: ctx.sessionController,
        sessionId: target.session.session,
        flowName,
        fromLabel: sourceLabel,
        toLabel: targetLabel,
        text: message,
        kind: 'send',
        signal: exec.signal,
      })
      requestId = result.requestId
    }
    if (kind === 'send') {
      try {
        await activity?.record({
          flowId: source.flow.id,
          flowName,
          kind: 'send',
          actor: sourceLabel,
          actorAgent: source.agent.name,
          target: targetLabel,
          targetAgent: target.agent.name,
          sourceSessionId: source.session.session,
          targetSessionId: target.session.session,
          requestId,
          text: message,
        })
      } catch (error) {
        log(error, 'record a sent flow message in the activity timeline')
      }
      try {
        await notifications?.add({
          id: requestId,
          sessionId: target.session.session,
          kind: 'request',
          flowName,
          from: sourceLabel,
          to: targetLabel,
          createdAt: Date.now(),
        })
      } catch (error) {
        log(error, 'register a sent flow message in the notification inbox')
      }
    }
    return { accepted: true, requestId, target: targetLabel }
  }

  async function executeStatus(args, exec) {
    if (args === null || typeof args !== 'object' || Array.isArray(args)) {
      throw validationError('Use um objeto com o campo "text".')
    }
    for (const key of Object.keys(args)) {
      if (key !== 'text') throw validationError(`Campo desconhecido: "${key}".`)
    }
    const text = typeof args.text === 'string' ? args.text.trim() : ''
    if (text === '') throw validationError('O status não pode ficar vazio.')
    if (text.length > 280) throw validationError('O status deve ter no máximo 280 caracteres.')
    const { source } = await resolveSource(exec.agent)
    const event = await activity?.record({
      flowId: source.flow.id,
      flowName: source.flow.name,
      kind: 'status',
      actor: flowParticipantLabel(source.agent.name, source.session),
      actorAgent: source.agent.name,
      sourceSessionId: source.session.session,
      text,
    })
    if (event === null || event === undefined) {
      throw validationError('Não foi possível publicar o status neste Host.')
    }
    return { accepted: true, activityId: event.id }
  }

  function definition(kind, name, description) {
    return {
      name,
      description,
      parameters: PARAMETERS,
      output: {
        schema: OUTPUT_SCHEMA,
        render: (_args, value) => [{
          type: 'text',
          text: kind === 'ask'
            ? (typeof value.answer === 'string'
              ? `Resposta de "${value.target}": ${value.answer}`
              : `Solicitação enviada para "${value.target}" e enfileirada. A resposta chegará depois como uma nova mensagem do fluxo; não é preciso esperar.`)
            : `Mensagem enviada para "${value.target}" e enfileirada. Este envio não terá resposta automática.`,
        }],
      },
      execute: (args, exec) => execute(args, exec, kind),
    }
  }

  function actionDefinition() {
    return {
      name: ACTION_TOOL,
      description: ACTION_DESCRIPTION,
      parameters: PARAMETERS,
      output: {
        schema: ACTION_OUTPUT_SCHEMA,
        render: (_args, value) => [{
          type: 'text',
          text: value?.accepted === true
            ? (typeof value.answer === 'string'
              ? `Ação autorizada pelo usuário e executada por "${value.target}". Resposta: ${value.answer}`
              : `Solicitação de ação autorizada pelo usuário e enviada para "${value.target}". A resposta chegará depois como uma nova mensagem do fluxo.`)
            : value?.denied === true
              ? `O usuário negou a solicitação de ação para "${value.target}"; nada foi enviado.`
              : `A solicitação de ação para "${value.target}" não foi confirmada; nada foi enviado.`,
        }],
      },
      execute: (args, exec) => execute(args, exec, 'action'),
    }
  }

  function statusDefinition() {
    return {
      name: STATUS_TOOL,
      description: STATUS_DESCRIPTION,
      parameters: STATUS_PARAMETERS,
      output: {
        schema: STATUS_OUTPUT_SCHEMA,
        render: (_args, value) => [{
          type: 'text',
          text: value?.accepted === true
            ? 'Status publicado no painel de acompanhamento do fluxo.'
            : 'Não foi possível publicar o status.',
        }],
      },
      execute: (args, exec) => executeStatus(args, exec),
    }
  }

  const tools = [
    definition('ask', ASK_TOOL, ASK_DESCRIPTION),
    definition('send', SEND_TOOL, SEND_DESCRIPTION),
    actionDefinition(),
    statusDefinition(),
  ]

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
        log(error, `dispose the flow tools of "${id}"`)
      }
      entries.delete(id)
    }

    for (const [id, agent] of live) {
      if (!memberships.has(id) || entries.has(id)) continue
      const disposers = []
      try {
        if (agent.ctx?.tools === undefined) {
          throw new Error('the Agent context has no tools service')
        }
        for (const tool of tools) {
          disposers.push(agent.ctx.tools.register(tool))
        }
      } catch (error) {
        for (const dispose of disposers) {
          try {
            dispose()
          } catch {
            // The registration failed; cleanup is best effort.
          }
        }
        log(error, `register the flow tools of "${id}"`)
        continue
      }
      entries.set(id, {
        dispose: () => {
          for (const dispose of disposers) dispose()
        },
      })
    }
  }

  function sync(extraAgents = []) {
    const run = queue
      .then(() => runSync(extraAgents))
      .catch(error => log(error, 'synchronize flow tools'))
    queue = run.then(() => undefined, () => undefined)
    return run
  }

  function remove(agent) {
    const entry = entries.get(agent.id)
    if (entry === undefined) return
    entries.delete(agent.id)
    try {
      entry.dispose()
    } catch (error) {
      log(error, `dispose the flow tools of "${agent.id}"`)
    }
  }

  function dispose() {
    disposed = true
    for (const entry of entries.values()) {
      try {
        entry.dispose()
      } catch (error) {
        log(error, 'dispose flow tools')
      }
    }
    entries.clear()
  }

  return { sync, remove, dispose }
}
