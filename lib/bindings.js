/** Bind configured flow sessions to the live workspace registry. */

import { workspacePathKey } from './resolve.js'

/**
 * The first valid flow binding for each Session wins, so prompt and tool
 * scopes stay consistent when two flow files name the same Session.
 *
 * @param {{ flows: Array<any> }} loaded
 * @param {{ list(): Array<any> }} workspaceRegistry
 * @returns {Map<string, { flow: any, agent: any, session: any }>}
 */
export function collectFlowBindings(loaded, workspaceRegistry) {
  const workspaces = new Map()
  for (const workspace of workspaceRegistry.list()) {
    workspaces.set(workspacePathKey(workspace.path), workspace)
  }

  const bindings = new Map()
  for (const flow of loaded.flows) {
    for (const agent of flow.agents) {
      for (const session of agent.sessions) {
        if (bindings.has(session.session)) continue
        const workspace = workspaces.get(workspacePathKey(session.workspace))
        if (workspace === undefined || !workspace.sessionIds.includes(session.session)) continue
        bindings.set(session.session, { flow, agent, session })
      }
    }
  }
  return bindings
}

/**
 * Every valid flow membership for each Session. The same Session can be used
 * by different flows (with its own contact profile in each flow).
 *
 * @param {{ flows: Array<any> }} loaded
 * @param {{ list(): Array<any> }} workspaceRegistry
 * @returns {Map<string, Array<{ flow: any, agent: any, session: any }>>}
 */
export function collectFlowMemberships(loaded, workspaceRegistry) {
  const workspaces = new Map()
  for (const workspace of workspaceRegistry.list()) {
    workspaces.set(workspacePathKey(workspace.path), workspace)
  }

  const memberships = new Map()
  for (const flow of loaded.flows) {
    for (const agent of flow.agents) {
      for (const session of agent.sessions) {
        const workspace = workspaces.get(workspacePathKey(session.workspace))
        if (workspace === undefined || !workspace.sessionIds.includes(session.session)) continue
        let list = memberships.get(session.session)
        if (list === undefined) {
          list = []
          memberships.set(session.session, list)
        }
        list.push({ flow, agent, session })
      }
    }
  }
  return memberships
}
