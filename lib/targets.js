/** Resolve a flow participant to a live Session workspace, without resuming it. */

import { workspacePathKey } from './resolve.js'

/**
 * @param {Array<any>} flows
 * @param {string} flowId
 * @param {string} sessionId
 * @param {{ list(): Array<any> }} workspaceRegistry
 * @returns {{ ok: true, flow: any, agent: any, session: any } | { ok: false, code: string }}
 */
export function findFlowTarget(flows, flowId, sessionId, workspaceRegistry) {
  const flow = flows.find(item => item.id === flowId)
  if (flow === undefined) return { ok: false, code: 'flow-not-found' }

  let found = null
  for (const agent of flow.agents) {
    for (const session of agent.sessions) {
      if (session.session !== sessionId) continue
      found = { agent, session }
      break
    }
    if (found !== null) break
  }
  if (found === null) return { ok: false, code: 'target-session-not-found' }

  const workspaces = new Map()
  for (const workspace of workspaceRegistry.list()) {
    workspaces.set(workspacePathKey(workspace.path), workspace)
  }
  const workspace = workspaces.get(workspacePathKey(found.session.workspace))
  if (workspace === undefined || !workspace.sessionIds.includes(sessionId)) {
    return { ok: false, code: 'target-session-unavailable' }
  }

  return { ok: true, flow, agent: found.agent, session: found.session }
}

/**
 * Resolve an agent name plus optional session label/ID inside one flow.
 * Missing session selection is an error when the agent has more than one
 * configured Session.
 *
 * @param {{ agents: Array<any> }} flow
 * @param {string} agentName
 * @param {string | undefined} sessionLabel
 * @returns {{ ok: true, agent: any, session: any } | { ok: false, code: string, choices?: string[] }}
 */
export function resolveFlowParticipant(flow, agentName, sessionLabel) {
  const wantedAgent = typeof agentName === 'string' ? agentName.trim().toLocaleLowerCase('pt-BR') : ''
  if (wantedAgent === '') return { ok: false, code: 'target-agent-empty' }

  const agent = flow.agents.find(candidate => candidate.name.trim().toLocaleLowerCase('pt-BR') === wantedAgent)
  if (agent === undefined) {
    return { ok: false, code: 'target-agent-not-found', choices: flow.agents.map(candidate => candidate.name) }
  }

  const sessions = agent.sessions
  if (sessionLabel !== undefined && sessionLabel.trim() !== '') {
    const wantedSession = sessionLabel.trim().toLocaleLowerCase('pt-BR')
    const session = sessions.find(candidate => (
      candidate.label.trim().toLocaleLowerCase('pt-BR') === wantedSession
      || candidate.session.toLocaleLowerCase('pt-BR') === wantedSession
    ))
    if (session !== undefined) return { ok: true, agent, session }
    return {
      ok: false,
      code: 'target-session-not-found',
      choices: sessions.map(candidate => candidate.label !== '' ? candidate.label : candidate.session),
    }
  }

  if (sessions.length === 1) return { ok: true, agent, session: sessions[0] }
  return {
    ok: false,
    code: 'target-session-required',
    choices: sessions.map(candidate => candidate.label !== '' ? candidate.label : candidate.session),
  }
}
