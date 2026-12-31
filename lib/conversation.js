/** Read a compact text-only view of one Session without resuming its Agent. */

import {
  buildFlowRequestMessage,
  flowParticipantLabel,
  isManagedFlowMessage,
  parseFlowMessage,
} from './flow-messages.js'
import { resolveFlowParticipant } from './targets.js'

const FLOW_TOOL_NAMES = new Set(['session_flow_ask', 'session_flow_send', 'session_flow_action'])

/**
 * @param {unknown} content
 * @returns {string}
 */
export function contentText(content) {
  if (!Array.isArray(content)) return ''
  return content
    .filter(block => block !== null && typeof block === 'object' && block.type === 'text')
    .map(block => typeof block.text === 'string' ? block.text : '')
    .filter(text => text !== '')
    .join('\n\n')
    .trim()
}

/**
 * @param {any} agent
 * @returns {Array<{ id: string, text: string, nonTextTypes: string[], managed: boolean }>}
 */
export function queueEntries(agent) {
  const queued = agent?.inbox?.nextTurn
  if (!Array.isArray(queued)) return []
  return queued
    .map((message) => {
      const content = Array.isArray(message.content) ? message.content : []
      return {
        id: String(message.id ?? ''),
        text: contentText(content),
        managed: isManagedFlowMessage(message),
        nonTextTypes: [...new Set(content
          .filter(block => block !== null && typeof block === 'object' && block.type !== 'text')
          .map(block => String(block.type ?? 'content')))],
      }
    })
    .filter(entry => entry.text !== '' || entry.nonTextTypes.length > 0)
}

/**
 * @param {any} sessionController
 * @param {string} sessionId
 * @param {{
 *   signal?: AbortSignal,
 *   maxMessages?: number,
 *   source?: { flow: any, agent: any, session: any },
 * }} [options]
 * @returns {Promise<{ messages: Array<{ id: string, role: 'user' | 'assistant', text: string, flow: any, seq: number, time: number }>, hasMore: boolean }>}
 */
export async function readConversation(sessionController, sessionId, options = {}) {
  const page = await sessionController.events({
    address: { kind: 'session', sessionId },
    maxMessages: options.maxMessages ?? 80,
  }, options.signal)
  const messages = []
  /** @type {Map<string, { args: any, name: string, seq: number, time: number }>} */
  const pendingFlowCalls = new Map()

  function outgoingFlowCard(call) {
    const source = options.source
    if (source === undefined) return null
    const resolved = resolveFlowParticipant(
      source.flow,
      call.args.to,
      call.args.session === '' ? undefined : call.args.session,
    )
    if (!resolved.ok) return null
    if (resolved.agent.name === source.agent.name) return null
    return {
      flowName: source.flow.name,
      from: flowParticipantLabel(source.agent.name, source.session),
      to: flowParticipantLabel(resolved.agent.name, resolved.session),
      reply: false,
      body: call.args.message,
      outgoing: true,
    }
  }

  for (const record of page.records ?? []) {
    const event = record?.type === 'event' ? record.event : record
    if (event === null || typeof event !== 'object') continue

    if (event.type === 'user/message') {
      const data = event.data
      if (data?.source?.kind !== 'user') continue
      const text = contentText(data.content)
      if (text === '') continue
      messages.push({
        id: String(data.id ?? `user-${event.seq}`),
        role: 'user',
        text,
        flow: parseFlowMessage(text),
        rpcId: typeof data.source.rpcId === 'string' ? data.source.rpcId : null,
        seq: event.seq,
        time: event.time,
      })
      continue
    }

    if (event.type === 'tool/call') {
      if (typeof event.data?.name === 'string' && FLOW_TOOL_NAMES.has(event.data.name)) {
        let args = null
        try {
          args = JSON.parse(event.data.arguments)
        } catch {
          args = null
        }
        if (
          args !== null
          && typeof args === 'object'
          && typeof args.to === 'string'
          && typeof args.message === 'string'
          && args.message.trim() !== ''
        ) {
          pendingFlowCalls.set(String(event.data.callId ?? ''), {
            args: {
              to: args.to.trim(),
              session: typeof args.session === 'string' ? args.session.trim() : '',
              message: args.message.trim(),
            },
            name: event.data.name,
            seq: event.seq,
            time: event.time,
          })
        }
      }
      continue
    }

    if (event.type === 'tool/result') {
      const callId = String(event.data?.message?.toolCallId ?? '')
      const call = pendingFlowCalls.get(callId)
      if (call === undefined) continue
      pendingFlowCalls.delete(callId)
      if (event.data?.message?.isError === true) continue
      const flow = outgoingFlowCard(call)
      if (flow === null) continue
      messages.push({
        id: `flow-out-${callId}`,
        role: 'user',
        text: buildFlowRequestMessage({
          flowName: flow.flowName,
          fromLabel: flow.from,
          toLabel: flow.to,
          text: flow.body,
        }),
        flow,
        rpcId: null,
        seq: event.seq,
        time: event.time,
      })
      continue
    }

    if (event.type === 'assistant/message') {
      const message = event.data?.message
      const text = contentText(message?.content)
      if (text === '') continue
      messages.push({
        id: String(message.id ?? `assistant-${event.seq}`),
        role: 'assistant',
        text,
        flow: null,
        rpcId: null,
        seq: event.seq,
        time: event.time,
      })
    }
  }

  messages.sort((left, right) => left.seq - right.seq)
  return { messages, hasMore: page.hasMore === true }
}
