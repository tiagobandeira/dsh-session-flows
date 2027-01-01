/** Read the workspaces/Sessions used by the flow editor and create real DSH Sessions. */

import { workspaceDirectory } from './workspace.js'

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @returns {Promise<{ workspaces: Array<any>, presets: Array<any> }>}
 */
export async function listFlowCatalog(ctx) {
  const workspaces = ctx.workspaceRegistry.list()
  const headersByWorkspace = new Map()
  for (const workspace of workspaces) {
    headersByWorkspace.set(
      workspace.id,
      new Map(workspace.getSessionHeaders().map(header => [header.id, header])),
    )
  }

  const sessionIds = workspaces.flatMap(workspace => workspace.sessionIds)
  const titlesById = new Map()
  if (sessionIds.length > 0 && typeof ctx.sessionQuery?.readTitleSnapshots === 'function') {
    try {
      const results = await ctx.sessionQuery.readTitleSnapshots(
        sessionIds,
        AbortSignal.timeout(4_000),
      )
      for (const result of results ?? []) {
        if (result?.status !== 'fulfilled') continue
        const title = result.value?.title?.title
        if (typeof title === 'string' && title.trim() !== '') {
          titlesById.set(result.sessionId, title.trim())
        }
      }
    } catch {
      // Titles are a convenience; the session id remains a valid fallback.
    }
  }

  let presets = []
  const presetService = typeof ctx.get === 'function' ? ctx.get('agentPresets') : undefined
  if (presetService !== undefined) {
    let timer
    try {
      const listed = await Promise.race([
        presetService.list(),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve(null), 2_000)
          timer.unref?.()
        }),
      ])
      if (Array.isArray(listed)) presets = listed
      else {
        ctx.logger?.warn?.('session-flows: listing DSH agent presets took too long; using the default preset')
      }
    } catch (error) {
      ctx.logger?.error?.(
        `session-flows: could not list DSH agent presets: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
      )
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  return {
    workspaces: workspaces.map(workspace => ({
      id: workspace.id,
      path: workspaceDirectory(ctx.workspaceRegistry, workspace) ?? '',
      title: workspace.title,
      sessions: workspace.sessionIds.map(sessionId => {
        const header = headersByWorkspace.get(workspace.id)?.get(sessionId)
        return {
          id: sessionId,
          title: titlesById.get(sessionId) ?? null,
          agentPreset: header?.agentPreset ?? null,
        }
      }),
    })),
    presets: presets
      .filter(preset => preset !== null && typeof preset === 'object')
      .map(preset => ({
        id: preset.id,
        name: preset.name ?? preset.id,
        description: preset.description ?? '',
        broken: typeof preset.broken === 'string' ? preset.broken : null,
      })),
  }
}

/**
 * Create one real DSH Session in a registered workspace. The optional title
 * makes the new Agent identifiable in the DSH sidebar immediately.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ workspaceId: string, agentPreset?: string, title?: string }} request
 * @returns {Promise<{ sessionId: string, title: string | null, titleError: string | null }>}
 */
export async function createFlowSession(ctx, request) {
  const workspaceId = typeof request?.workspaceId === 'string' ? request.workspaceId.trim() : ''
  if (workspaceId === '') throw adminError(400, 'workspace-required')
  const workspace = ctx.workspaceRegistry.get(workspaceId)
  if (workspace === undefined) throw adminError(404, 'workspace-not-found')

  const agentPreset = typeof request?.agentPreset === 'string' && request.agentPreset.trim() !== ''
    ? request.agentPreset.trim()
    : undefined
  const created = await ctx.sessionController.create({
    workspaceId,
    ...(agentPreset === undefined ? {} : { agentPreset }),
  })
  const sessionId = typeof created?.sessionId === 'string' ? created.sessionId : ''
  if (sessionId === '') throw adminError(500, 'session-create-failed')

  const title = typeof request?.title === 'string' ? request.title.trim() : ''
  let titleError = null
  if (title !== '') {
    try {
      await ctx.sessionController.rename({ sessionId, title })
    } catch (error) {
      titleError = typeof error?.code === 'string' ? error.code : 'title-failed'
      ctx.logger?.error?.(
        `session-flows: could not title new Session "${sessionId}": ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
      )
    }
  }

  return { sessionId, title: title === '' ? null : title, titleError }
}

/**
 * @param {number} status
 * @param {string} code
 */
function adminError(status, code) {
  const error = new Error(code)
  error.status = status
  error.code = code
  return error
}
