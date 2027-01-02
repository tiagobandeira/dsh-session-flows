/** Persist user-created workflow models that live in the Explorar tab. */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { DEFAULT_MODELS } from './default-models.js'

const STATE_DIRECTORY = '.state'
const STATE_FILE = 'models.json'
const MAX_FILE_BYTES = 1024 * 1024
const MAX_MODELS = 80
const MAX_AGENTS = 30
const MAX_STAGES = 50
const MAX_NAME = 200
const MAX_TAGLINE = 200
const MAX_STORY = 6_000
const MAX_RESULT = 2_000
const MAX_INSTRUCTIONS = 100_000

/**
 * @param {{ flowsDirectory: string, ctx?: any }} options
 */
export function createModelStore({ flowsDirectory, ctx }) {
  const directory = path.join(flowsDirectory, STATE_DIRECTORY)
  const file = path.join(directory, STATE_FILE)
  /** @type {Array<any>} */
  let userModels = []
  let writes = Promise.resolve()

  const ready = load()

  function log(error, action) {
    ctx?.logger?.error?.(
      `session-flows: could not ${action}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`,
    )
  }

  async function load() {
    try {
      await mkdir(directory, { recursive: true })
      const raw = await readFile(file, 'utf8')
      const parsed = JSON.parse(raw)
      const items = Array.isArray(parsed?.models) ? parsed.models : []
      const seen = new Set()
      userModels = []
      for (const item of items) {
        const normalized = normalizeStored(item)
        if (normalized === null || seen.has(normalized.id)) continue
        seen.add(normalized.id)
        userModels.push(normalized)
      }
      userModels.sort((left, right) => right.updatedAt - left.updatedAt)
    } catch (error) {
      if (error?.code !== 'ENOENT') log(error, 'load the models')
      userModels = []
    }
  }

  async function persist() {
    await mkdir(directory, { recursive: true })
    const temporary = path.join(directory, `.${STATE_FILE}.${randomUUID()}.tmp`)
    const serialized = `${JSON.stringify({ version: 1, models: userModels }, null, 2)}\n`
    if (Buffer.byteLength(serialized, 'utf8') > MAX_FILE_BYTES) {
      throw modelError(413, 'models-too-large')
    }
    await writeFile(temporary, serialized, 'utf8')
    await rename(temporary, file)
    await rmQuiet(temporary)
  }

  async function list() {
    await ready
    return {
      defaultModels: DEFAULT_MODELS,
      userModels: userModels.map(model => ({ ...model })),
    }
  }

  async function save(input) {
    await ready
    const run = writes.then(async () => {
      const normalized = normalizeInput(input, userModels)
      const previous = userModels
      userModels = [normalized, ...userModels.filter(model => model.id !== normalized.id)]
        .sort((left, right) => right.updatedAt - left.updatedAt)
        .slice(0, MAX_MODELS)
      try {
        await persist()
      } catch (error) {
        // Put the old snapshot back when the write fails.
        userModels = previous
        log(error, 'save the models')
        throw modelError(
          Number.isInteger(error?.status) ? error.status : 500,
          typeof error?.code === 'string' ? error.code : 'models-write-failed',
        )
      }
      return { ...normalized }
    })
    writes = run.then(() => undefined, () => undefined)
    return run
  }

  return { list, save, ready }
}

function normalizeInput(input, existing) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw modelError(400, 'model-invalid')
  }
  const existingModel = typeof input.id === 'string' && input.id.trim() !== ''
    ? existing.find(model => model.id === input.id.trim())
    : undefined
  if (typeof input.id === 'string' && input.id.trim() !== '') {
    if (DEFAULT_MODELS.some(model => model.id === input.id.trim())) {
      throw modelError(400, 'default-model-readonly')
    }
    if (existingModel === undefined) throw modelError(404, 'model-not-found')
  }

  const name = trimmed(input.name)
  if (name === '' || name.length > MAX_NAME) throw modelError(400, 'model-name-invalid')
  const source = 'user'
  const id = existingModel?.id ?? `model-${slug(name)}-${randomUUID().slice(0, 8)}`

  const tagline = typeof input.tagline === 'string'
    ? clipped(input.tagline, MAX_TAGLINE)
    : (existingModel?.tagline ?? '')
  const story = typeof input.story === 'string'
    ? clipped(input.story, MAX_STORY)
    : (existingModel?.story ?? '')
  const result = typeof input.result === 'string'
    ? clipped(input.result, MAX_RESULT)
    : (existingModel?.result ?? '')
  const instructions = input.instructions === undefined
    ? (existingModel?.instructions ?? '')
    : typeof input.instructions === 'string'
      ? clipped(input.instructions, MAX_INSTRUCTIONS)
      : ''
  if (instructions.length > MAX_INSTRUCTIONS) throw modelError(413, 'model-instructions-too-long')

  if (!Array.isArray(input.agents) || input.agents.length === 0 || input.agents.length > MAX_AGENTS) {
    throw modelError(400, 'model-agents-invalid')
  }
  const names = new Set()
  const agents = []
  for (const raw of input.agents) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw modelError(400, 'model-agent-invalid')
    const agentName = trimmed(raw.name)
    if (agentName === '' || agentName.length > MAX_NAME) throw modelError(400, 'model-agent-name-invalid')
    const folded = agentName.toLocaleLowerCase()
    if (names.has(folded)) throw modelError(400, 'model-agent-name-duplicate')
    names.add(folded)
    agents.push({
      name: agentName,
      role: trimmed(raw.role).slice(0, 300),
      instructions: typeof raw.instructions === 'string' ? clipped(raw.instructions, 30_000) : '',
      sessionHint: typeof raw.sessionHint === 'string' ? clipped(raw.sessionHint, 300) : '',
    })
  }

  const rawStages = Array.isArray(input.stages) ? input.stages : []
  if (rawStages.length > MAX_STAGES) throw modelError(400, 'model-stages-invalid')
  const stages = []
  for (const raw of rawStages) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw modelError(400, 'model-stage-invalid')
    const stageName = trimmed(raw.name)
    if (stageName === '') throw modelError(400, 'model-stage-invalid')
    stages.push({ name: clipped(stageName, MAX_NAME), owner: trimmed(raw.owner).slice(0, MAX_NAME) })
  }

  const now = Date.now()
  return {
    id,
    source,
    name,
    tagline,
    story,
    result,
    instructions,
    teamLabel: agents.filter(agent => agent.name.toLocaleLowerCase() !== 'orquestrador').map(agent => agent.name).join(' · '),
    agents,
    stages,
    createdAt: existingModel?.createdAt ?? now,
    updatedAt: now,
  }
}

function normalizeStored(item) {
  if (
    item === null
    || typeof item !== 'object'
    || typeof item.id !== 'string'
    || item.id.trim() === ''
    || item.source !== 'user'
    || typeof item.name !== 'string'
    || item.name.trim() === ''
    || !Array.isArray(item.agents)
    || item.agents.length === 0
  ) return null
  try {
    return normalizeInput({
      ...item,
      id: item.id,
      agents: item.agents,
      stages: Array.isArray(item.stages) ? item.stages : [],
    }, [item])
  } catch {
    return null
  }
}

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function clipped(value, max) {
  return value.length > max ? value.slice(0, max) : value
}

function slug(value) {
  const ascii = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return ascii === '' ? 'modelo' : ascii.slice(0, 60)
}

async function rmQuiet(file) {
  try {
    await rm(file, { force: true })
  } catch {
    // Best-effort temporary-file cleanup.
  }
}

function modelError(status, code) {
  const error = new Error(code)
  error.status = status
  error.code = code
  return error
}
