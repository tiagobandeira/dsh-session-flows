/** Read and validate JSON flow definitions without touching any Session. */

import { randomUUID } from 'node:crypto'
import { readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const MAX_FLOW_FILE_BYTES = 1024 * 1024
export const MAX_FLOW_INSTRUCTIONS_LENGTH = 100_000

/**
 * Load every `*.json` flow in one directory. Invalid files are reported beside
 * the valid flows so one broken file does not hide the rest.
 *
 * @param {string} directory
 * @returns {Promise<{flows: Flow[], errors: FlowError[], missing: boolean}>}
 */
export async function loadFlows(directory) {
  let entries
  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return { flows: [], errors: [], missing: true }
    }
    throw error
  }

  const files = entries
    .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))

  const flows = []
  const errors = []
  for (const file of files) {
    const fullPath = path.join(directory, file)
    let raw
    try {
      const info = await stat(fullPath)
      if (info.size > MAX_FLOW_FILE_BYTES) {
        errors.push({ file, code: 'file-too-large' })
        continue
      }
      raw = await readFile(fullPath, 'utf8')
    } catch (error) {
      errors.push({
        file,
        code: 'file-read-error',
        debug: error instanceof Error ? error.message : String(error),
      })
      continue
    }

    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      const debug = error instanceof Error ? error.message : String(error)
      const location = /line\s+(\d+)\s+column\s+(\d+)/i.exec(debug)
      errors.push({
        file,
        code: 'invalid-json',
        ...(location === null ? {} : {
          params: { line: Number(location[1]), column: Number(location[2]) },
        }),
        debug,
      })
      continue
    }

    const issues = validateFlow(parsed)
    if (issues.length > 0) {
      for (const issue of issues) errors.push({ file, ...issue })
      continue
    }
    flows.push({
      id: file.replace(/\.json$/i, ''),
      file,
      ...validatedFlow(parsed),
    })
  }

  return { flows, errors, missing: false }
}

/**
 * Create a new flow file or replace an existing flow while preserving its file
 * identity. The editor sends only the declared flow fields; the normalized
 * result is written atomically.
 *
 * @param {string} directory
 * @param {string | null | undefined} flowId
 * @param {unknown} input
 * @returns {Promise<{ flowId: string, flow: Flow }>}
 */
export async function saveFlow(directory, flowId, input) {
  const issues = validateFlow(input)
  if (issues.length > 0) throw flowError(400, 'flow-invalid', { issues })
  if (
    isRecord(input)
    && typeof input.instructions === 'string'
    && input.instructions.length > MAX_FLOW_INSTRUCTIONS_LENGTH
  ) {
    throw flowError(413, 'instructions-too-long')
  }

  const normalized = validatedFlow(/** @type {Record<string, unknown>} */ (input))
  let id = typeof flowId === 'string' ? flowId.trim() : ''
  if (id !== '' && !/^[A-Za-z0-9._-]+$/.test(id)) throw flowError(400, 'flow-id-invalid')

  if (id !== '') {
    let exists = false
    try {
      exists = (await stat(path.join(directory, `${id}.json`))).isFile()
    } catch (error) {
      if (error?.code !== 'ENOENT') throw flowError(500, 'flow-read-failed', { cause: error })
    }
    if (!exists) throw flowError(404, 'flow-not-found')
  } else {
    id = await uniqueFlowId(directory, normalized.name)
  }

  const file = `${id}.json`
  const filePath = path.join(directory, file)
  const serialized = `${JSON.stringify(normalized, null, 2)}\n`
  if (Buffer.byteLength(serialized, 'utf8') > MAX_FLOW_FILE_BYTES) {
    throw flowError(413, 'flow-too-large')
  }
  const temporary = path.join(directory, `.${file}.${randomUUID()}.tmp`)
  try {
    await writeFile(temporary, serialized, 'utf8')
    await rename(temporary, filePath)
  } catch (error) {
    throw flowError(500, 'flow-write-failed', { cause: error })
  } finally {
    await rm(temporary, { force: true }).catch(() => {})
  }
  return { flowId: id, flow: { id, file, ...normalized } }
}

/**
 * Delete one valid flow file. DSH Sessions and conversations are untouched.
 *
 * @param {string} directory
 * @param {string} flowId
 * @returns {Promise<{ flowId: string }>}
 */
export async function deleteFlow(directory, flowId) {
  const id = typeof flowId === 'string' ? flowId.trim() : ''
  if (id === '') throw flowError(400, 'flow-id-required')
  const loaded = await loadFlows(directory)
  const flow = loaded.flows.find(item => item.id === id)
  if (flow === undefined) throw flowError(404, 'flow-not-found')
  try {
    await rm(path.join(directory, flow.file), { force: true })
  } catch (error) {
    throw flowError(500, 'flow-delete-failed', { cause: error })
  }
  return { flowId: id }
}

async function uniqueFlowId(directory, name) {
  const base = slugify(name)
  for (let suffix = 1; suffix < 10000; suffix += 1) {
    const candidate = suffix === 1 ? base : `${base}-${suffix}`
    const filePath = path.join(directory, `${candidate}.json`)
    try {
      await stat(filePath)
    } catch (error) {
      if (error?.code === 'ENOENT') return candidate
      throw flowError(500, 'flow-id-failed', { cause: error })
    }
  }
  throw flowError(409, 'flow-id-exhausted')
}

function slugify(value) {
  const text = typeof value === 'string' ? value : ''
  const ascii = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return ascii === '' ? 'flow' : ascii.slice(0, 80)
}

function flowError(status, code, options) {
  const error = new Error(code, options)
  error.status = status
  error.code = code
  if (options?.issues !== undefined) error.issues = options.issues
  return error
}

/**
 * @typedef {{ code: string, params?: Record<string, number | string>, debug?: string }} FlowIssue
 * @typedef {FlowIssue & { file: string | null }} FlowError
 * @typedef {{ label: string, workspace: string, session: string }} FlowSession
 * @typedef {{
 *   name: string,
 *   role: string,
 *   instructions: string,
 *   sessions: FlowSession[],
 * }} FlowAgent
 * @typedef {{
 *   name: string,
 *   instructions: string,
 *   agents: FlowAgent[],
 * }} Flow
 */

/**
 * @param {unknown} input
 * @returns {FlowIssue[]}
 */
function validateFlow(input) {
  const issues = []
  if (!isRecord(input)) {
    return [{ code: 'root-not-object' }]
  }

  const name = trimmedText(input.name)
  if (name === '') issues.push({ code: 'name-invalid' })
  if (input.instructions !== undefined && typeof input.instructions !== 'string') {
    issues.push({ code: 'instructions-invalid' })
  }
  if (!Array.isArray(input.agents) || input.agents.length === 0) {
    issues.push({ code: 'agents-invalid' })
    return issues
  }

  const agentNames = new Set()
  const sessionIds = new Set()
  for (const [index, raw] of input.agents.entries()) {
    const agent = index + 1
    if (!isRecord(raw)) {
      issues.push({ code: 'agent-invalid', params: { agent } })
      continue
    }

    const agentName = trimmedText(raw.name)
    if (agentName === '') {
      issues.push({ code: 'agent-name-invalid', params: { agent } })
    } else {
      const folded = agentName.toLowerCase()
      if (agentNames.has(folded)) {
        issues.push({ code: 'agent-name-duplicate', params: { agent, name: agentName } })
      }
      agentNames.add(folded)
    }

    if (raw.role !== undefined && typeof raw.role !== 'string') {
      issues.push({ code: 'agent-role-invalid', params: { agent } })
    }
    if (raw.instructions !== undefined && typeof raw.instructions !== 'string') {
      issues.push({ code: 'agent-instructions-invalid', params: { agent } })
    }

    if (!Array.isArray(raw.sessions) || raw.sessions.length === 0) {
      issues.push({ code: 'agent-sessions-invalid', params: { agent } })
    } else {
      for (const [sessionIndex, sessionRaw] of raw.sessions.entries()) {
        const session = sessionIndex + 1
        if (!isRecord(sessionRaw)) {
          issues.push({ code: 'session-invalid', params: { agent, session } })
          continue
        }
        const workspace = trimmedText(sessionRaw.workspace)
        const sessionId = trimmedText(sessionRaw.session)

        if (workspace === '') {
          issues.push({ code: 'session-workspace-invalid', params: { agent, session } })
        }
        if (sessionId === '') {
          issues.push({ code: 'session-id-invalid', params: { agent, session } })
        }
        if (sessionRaw.label !== undefined && typeof sessionRaw.label !== 'string') {
          issues.push({ code: 'session-label-invalid', params: { agent, session } })
        }
        if (sessionId !== '') {
          if (sessionIds.has(sessionId)) {
            issues.push({ code: 'session-duplicate', params: { agent, session } })
          }
          sessionIds.add(sessionId)
        }
      }
    }
  }

  return issues
}

/**
 * Normalize an already validated flow for the Client.
 *
 * @param {Record<string, unknown>} input
 * @returns {Flow}
 */
function validatedFlow(input) {
  const agents = /** @type {Record<string, unknown>[]} */ (input.agents)
  return {
    name: trimmedText(input.name),
    instructions: typeof input.instructions === 'string' ? input.instructions : '',
    agents: agents.map((raw) => ({
      name: trimmedText(raw.name),
      role: typeof raw.role === 'string' ? raw.role.trim() : '',
      instructions: typeof raw.instructions === 'string' ? raw.instructions : '',
      sessions: /** @type {Record<string, unknown>[]} */ (raw.sessions).map((session) => ({
        label: session.label === undefined ? '' : trimmedText(session.label),
        workspace: trimmedText(session.workspace),
        session: trimmedText(session.session),
      })),
    })),
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function trimmedText(value) {
  return typeof value === 'string' ? value.trim() : ''
}
