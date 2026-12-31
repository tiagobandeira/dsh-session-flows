/** Resolve JSON session references against the live DSH workspace and title indexes. */

import path from 'node:path'

/**
 * @param {string} workspacePath
 * @returns {string}
 */
export function workspacePathKey(workspacePath) {
  const resolved = path.resolve(workspacePath)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

/**
 * Add resolved title, availability, error, and current Agent status to each
 * configured Session. This function only reads DSH services; it never resumes
 * an Agent or changes a Session.
 *
 * @param {Array<any>} flows
 * @param {{
 *   workspaceRegistry: { list(): Array<any> },
 *   sessionQuery: { readTitleSnapshots(ids: string[], signal?: AbortSignal): Promise<Array<any>> },
 *   sessionController?: { state(request: any, signal?: AbortSignal): Promise<any> },
 *   agents: { get(id: string): any },
 *   includeTitles?: boolean,
 *   includeState?: boolean,
 *   signal?: AbortSignal,
 * }} services
 * @returns {Promise<Array<any>>}
 */
export async function resolveFlowSessions(flows, services) {
  const workspaces = new Map()
  for (const workspace of services.workspaceRegistry.list()) {
    workspaces.set(workspacePathKey(workspace.path), workspace)
  }

  const entries = []
  const availableIds = new Set()
  const resolvedFlows = flows.map((flow) => ({
    ...flow,
    agents: flow.agents.map((agent) => ({
      ...agent,
      sessions: agent.sessions.map((session) => {
        const workspace = workspaces.get(workspacePathKey(session.workspace))
        let error = null
        if (workspace === undefined) error = 'workspace-not-found'
        else if (!workspace.sessionIds.includes(session.session)) error = 'session-not-found'

        const available = error === null
        if (available) availableIds.add(session.session)
        const entry = {
          ...session,
          available,
          error,
          title: null,
          status: null,
        }
        entries.push(entry)
        return entry
      }),
    })),
  }))

  const titles = new Map()
  if (availableIds.size > 0 && services.includeTitles !== false) {
    try {
      const results = await services.sessionQuery.readTitleSnapshots([...availableIds], services.signal)
      for (const result of results) {
        if (result.status !== 'fulfilled') continue
        const title = result.value?.title?.title
        if (typeof title === 'string' && title.trim() !== '') {
          titles.set(result.sessionId, title.trim())
        }
      }
    } catch (error) {
      if (services.signal?.aborted) throw error
    }
  }

  for (const entry of entries) {
    if (!entry.available) continue
    entry.title = titles.get(entry.session) ?? null
    entry.pendingInput = []
    entry.status = services.agents.get(entry.session)?.status ?? 'idle'
  }

  if (availableIds.size > 0 && services.includeState !== false && typeof services.sessionController?.state === 'function') {
    const states = new Map()
    const results = await Promise.all([...availableIds].map(async (sessionId) => {
      try {
        const state = await services.sessionController.state({ sessionId }, services.signal)
        return [sessionId, state]
      } catch (error) {
        if (services.signal?.aborted) throw error
        return [sessionId, null]
      }
    }))
    for (const [sessionId, state] of results) states.set(sessionId, state)
    for (const entry of entries) {
      if (!entry.available) continue
      const state = states.get(entry.session)
      if (state === null || state === undefined) continue
      entry.status = state.running === true ? 'running' : 'idle'
      entry.pendingInput = Array.isArray(state.pendingInput) ? state.pendingInput : []
    }
  }

  return resolvedFlows
}
