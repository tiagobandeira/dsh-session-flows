/** Compose, parse, and queue ordinary flow messages without interrupting a turn. */

import { randomUUID } from 'node:crypto'

export const FLOW_REQUEST_PREFIX = 'session-flows:'
export const MAX_MESSAGE_LENGTH = 32_000

/**
 * @param {string} agentName
 * @param {{ label?: string, session?: string } | string | undefined} session
 * @returns {string}
 */
export function flowParticipantLabel(agentName, session) {
  const name = typeof agentName === 'string' ? agentName.trim() : ''
  const label = typeof session === 'string'
    ? session.trim()
    : [session?.label, session?.session]
        .map(value => typeof value === 'string' ? value.trim() : '')
        .find(value => value !== '') ?? ''
  return label === '' ? name : `${name} — ${label}`
}

/**
 * @param {{ flowName: string, fromLabel: string, toLabel: string, text: string }} options
 * @returns {string}
 */
export function buildFlowRequestMessage(options) {
  return `[Fluxo ${JSON.stringify(options.flowName)} — de ${JSON.stringify(options.fromLabel)} para ${JSON.stringify(options.toLabel)}]\n${options.text.trim()}`
}

/**
 * @param {{ flowName: string, fromLabel: string, toLabel: string, text: string }} options
 * @returns {string}
 */
export function buildFlowReplyMessage(options) {
  return `[Fluxo ${JSON.stringify(options.flowName)} — resposta de ${JSON.stringify(options.fromLabel)} para ${JSON.stringify(options.toLabel)}]\n${options.text.trim()}`
}

const JSON_STRING = '"(?:[^"\\\\]|\\\\.)*"'
const REQUEST_HEADER = new RegExp(
  `^\\[Fluxo (${JSON_STRING}) — de (${JSON_STRING}) para (${JSON_STRING})\\]\\n`,
  's',
)
const REPLY_HEADER = new RegExp(
  `^\\[Fluxo (${JSON_STRING}) — resposta de (${JSON_STRING}) para (${JSON_STRING})\\]\\n`,
  's',
)

function decodeHeader(match, reply) {
  try {
    return {
      flowName: JSON.parse(match[1]),
      from: JSON.parse(match[2]),
      to: JSON.parse(match[3]),
      reply,
      body: match.input.slice(match[0].length),
    }
  } catch {
    return null
  }
}

/**
 * Recognize the flow header for visual attribution. A malformed or older
 * header is treated as an ordinary user message.
 *
 * @param {string} text
 * @returns {{ flowName: string, from: string, to: string, reply: boolean, body: string } | null}
 */
export function parseFlowMessage(text) {
  if (typeof text !== 'string') return null
  const request = REQUEST_HEADER.exec(text)
  if (request !== null) return decodeHeader(request, false)
  const reply = REPLY_HEADER.exec(text)
  if (reply !== null) return decodeHeader(reply, true)
  return null
}

/**
 * Whether a queued user message was minted by this plugin.
 *
 * @param {{ source?: any } | undefined} message
 * @returns {boolean}
 */
export function isManagedFlowMessage(message) {
  const source = message?.source
  return source?.kind === 'user'
    && typeof source.rpcId === 'string'
    && source.rpcId.startsWith(FLOW_REQUEST_PREFIX)
}

/**
 * @param {string} kind
 * @returns {string}
 */
export function createFlowRequestId(kind) {
  return `${FLOW_REQUEST_PREFIX}${kind}:${randomUUID()}`
}

/**
 * @param {{ signal: AbortSignal }} options
 * @returns {AbortSignal}
 */
function signalFor(options) {
  return options.signal ?? AbortSignal.timeout(20_000)
}

/**
 * @param {{
 *   sessionController: { prompt(request: any, signal: AbortSignal): Promise<any> },
 *   sessionId: string,
 *   flowName: string,
 *   fromLabel: string,
 *   toLabel: string,
 *   text: string,
 *   kind: string,
 *   requestId?: string,
 *   signal?: AbortSignal,
 * }} options
 * @returns {Promise<{ requestId: string }>}
 */
export async function enqueueFlowMessage(options) {
  const requestId = typeof options.requestId === 'string' && options.requestId !== ''
    ? options.requestId
    : createFlowRequestId(options.kind)
  await options.sessionController.prompt({
    requestId,
    sessionId: options.sessionId,
    mode: 'queue',
    content: [{
      type: 'text',
      text: buildFlowRequestMessage(options),
    }],
  }, signalFor(options))
  return { requestId }
}

/**
 * @param {{
 *   sessionController: { prompt(request: any, signal: AbortSignal): Promise<any> },
 *   sessionId: string,
 *   flowName: string,
 *   fromLabel: string,
 *   toLabel: string,
 *   text: string,
 *   requestId?: string,
 *   signal?: AbortSignal,
 * }} options
 * @returns {Promise<{ requestId: string }>}
 */
export async function enqueueFlowReply(options) {
  const requestId = typeof options.requestId === 'string' && options.requestId !== ''
    ? options.requestId
    : createFlowRequestId('reply')
  await options.sessionController.prompt({
    requestId,
    sessionId: options.sessionId,
    mode: 'queue',
    content: [{
      type: 'text',
      text: buildFlowReplyMessage(options),
    }],
  }, signalFor(options))
  return { requestId }
}
