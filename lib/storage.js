/** Resolve and prepare the profile-local directory where user flow JSON lives. */

import { mkdir, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

/**
 * @param {string | undefined} configured
 * @param {NodeJS.ProcessEnv} [env]
 * @param {string} [home]
 * @returns {string}
 */
export function resolveFlowsDirectory(configured, env = process.env, home = os.homedir()) {
  if (typeof configured === 'string' && configured.trim() !== '') {
    return path.resolve(configured.trim())
  }
  const dshHome = nonEmpty(env.DSH_HOME) ?? path.join(home, '.dsh')
  const profile = nonEmpty(env.DSH_PROFILE) ?? 'desktop'
  const profileDirectory = nonEmpty(env.DSH_PROFILE_DIR) ?? path.join(dshHome, 'profiles', profile)
  return path.join(profileDirectory, 'session-flows')
}

/**
 * Create the data directory when it does not exist. Existing directories are
 * left untouched.
 *
 * @param {string} directory
 * @returns {Promise<boolean>} Whether the directory was created.
 */
export async function ensureFlowsDirectory(directory) {
  let info
  try {
    info = await stat(directory)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  if (info !== undefined) {
    if (!info.isDirectory()) throw new Error(`Flows path is not a directory: ${directory}`)
    return false
  }
  await mkdir(directory, { recursive: true })
  return true
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}
