/** Read workspace directories across the DSH 0.3 and 0.4 workspace models. */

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
 * Read the main directory of a DSH workspace.
 *
 * DSH 0.4 stores a workspace's directories in the environment named by
 * `defaultEnvironmentId` and no longer exposes `Workspace.path`. DSH 0.3
 * stores its single directory on `Workspace.path`. Prefer the environment
 * API when available, then fall back to the legacy field.
 *
 * @param {{
 *   environments?: { mainDirectory?: (id: string) => string },
 * } | undefined} workspaceRegistry
 * @param {{ defaultEnvironmentId?: string, path?: string } | undefined} workspace
 * @returns {string | null}
 */
export function workspaceDirectory(workspaceRegistry, workspace) {
  const environmentId = typeof workspace?.defaultEnvironmentId === 'string'
    ? workspace.defaultEnvironmentId
    : ''
  const environments = workspaceRegistry?.environments
  if (environmentId !== '' && typeof environments?.mainDirectory === 'function') {
    try {
      const directory = environments.mainDirectory(environmentId)
      if (typeof directory === 'string' && directory !== '') return directory
    } catch {
      // A workspace whose environment is unavailable is treated as unbound.
    }
  }
  return typeof workspace?.path === 'string' && workspace.path !== ''
    ? workspace.path
    : null
}

/**
 * Resolve registered workspaces by the directory used in flow definitions.
 * Workspaces without a readable main directory are omitted, so a session can
 * never match the process working directory by accident. When several
 * workspaces share a main directory, the first in registry order wins, matching
 * DSH's own directory lookup.
 *
 * @param {{
 *   list(): Array<any>,
 *   environments?: { mainDirectory?: (id: string) => string },
 * }} workspaceRegistry
 * @returns {Map<string, any>}
 */
export function workspaceIndex(workspaceRegistry) {
  const workspaces = new Map()
  for (const workspace of workspaceRegistry.list()) {
    const directory = workspaceDirectory(workspaceRegistry, workspace)
    if (directory === null) continue
    const key = workspacePathKey(directory)
    if (!workspaces.has(key)) workspaces.set(key, workspace)
  }
  return workspaces
}
