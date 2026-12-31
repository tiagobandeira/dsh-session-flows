/** Persist editable flow instructions without replacing unrelated JSON fields. */

import { randomUUID } from 'node:crypto'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { loadFlows, MAX_FLOW_FILE_BYTES } from './flows.js'

export const MAX_INSTRUCTIONS_LENGTH = 100_000

/**
 * Update only the top-level `instructions` field of one valid flow file.
 *
 * @param {string} flowsDirectory
 * @param {string} flowId
 * @param {string} instructions
 * @param {string} baseline
 * @returns {Promise<{ flowId: string, instructions: string }>}
 */
export async function saveFlowInstructions(flowsDirectory, flowId, instructions, baseline) {
  if (typeof flowId !== 'string' || flowId.trim() === '') {
    throw saveError(400, 'flow-id-required')
  }
  if (typeof instructions !== 'string') {
    throw saveError(400, 'instructions-invalid')
  }
  if (typeof baseline !== 'string') {
    throw saveError(400, 'baseline-required')
  }
  if (instructions.length > MAX_INSTRUCTIONS_LENGTH) {
    throw saveError(413, 'instructions-too-long')
  }

  const loaded = await loadFlows(flowsDirectory)
  const flow = loaded.flows.find(item => item.id === flowId)
  if (flow === undefined) throw saveError(404, 'flow-not-found')

  const filePath = path.join(flowsDirectory, flow.file)
  let raw
  try {
    raw = JSON.parse(await readFile(filePath, 'utf8'))
  } catch (error) {
    throw saveError(409, 'flow-changed', error)
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw saveError(409, 'flow-changed')
  }
  const currentInstructions = typeof raw.instructions === 'string' ? raw.instructions : ''
  if (currentInstructions !== baseline) {
    const conflict = saveError(409, 'flow-changed')
    conflict.currentInstructions = currentInstructions
    throw conflict
  }

  raw.instructions = instructions
  const serialized = `${JSON.stringify(raw, null, 2)}\n`
  if (Buffer.byteLength(serialized, 'utf8') > MAX_FLOW_FILE_BYTES) {
    throw saveError(413, 'flow-too-large')
  }
  const tempPath = path.join(flowsDirectory, `.${flow.file}.${randomUUID()}.tmp`)
  try {
    await writeFile(tempPath, serialized, 'utf8')
    await rename(tempPath, filePath)
  } catch (error) {
    throw saveError(500, 'flow-write-failed', error)
  } finally {
    await rm(tempPath, { force: true }).catch(() => {})
  }

  return { flowId, instructions }
}

/**
 * @param {number} status
 * @param {string} code
 * @param {unknown} [cause]
 */
function saveError(status, code, cause) {
  const error = new Error(code, cause === undefined ? undefined : { cause })
  error.status = status
  error.code = code
  return error
}
