import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'

import { collectFlowBindings, collectFlowMemberships } from '../lib/bindings.js'
import { listFlowCatalog } from '../lib/flow-admin.js'
import { resolveFlowSessions } from '../lib/resolve.js'
import { findFlowTarget } from '../lib/targets.js'
import { workspaceDirectory, workspaceIndex, workspacePathKey } from '../lib/workspace.js'

const SESSION_ID = 'session-1'
const WORKSPACE_ID = 'workspace-1'
const ENVIRONMENT_ID = 'environment-1'
const DIRECTORY = path.resolve('.test-work', 'flow', 'shared')

function legacyWorkspace() {
  return {
    id: WORKSPACE_ID,
    title: 'Flow workspace',
    path: DIRECTORY,
    sessionIds: [SESSION_ID],
    getSessionHeaders: () => [{ id: SESSION_ID, agentPreset: 'base' }],
  }
}

function environmentWorkspace() {
  return {
    id: WORKSPACE_ID,
    title: 'Flow workspace',
    defaultEnvironmentId: ENVIRONMENT_ID,
    sessionIds: [SESSION_ID],
    getSessionHeaders: () => [{ id: SESSION_ID, agentPreset: 'base' }],
  }
}

function legacyRegistry() {
  return { list: () => [legacyWorkspace()] }
}

function environmentRegistry() {
  return {
    list: () => [environmentWorkspace()],
    environments: {
      mainDirectory(id) {
        if (id !== ENVIRONMENT_ID) throw new Error(`unknown environment: ${id}`)
        return DIRECTORY
      },
    },
  }
}

function flow() {
  return {
    id: 'flow-1',
    name: 'Flow',
    instructions: '',
    agents: [{
      name: 'Contact',
      role: '',
      instructions: '',
      sessions: [{
        session: SESSION_ID,
        label: 'Session',
        workspace: DIRECTORY,
      }],
    }],
  }
}

const models = [
  { name: 'DSH 0.3 workspace.path', registry: legacyRegistry },
  { name: 'DSH 0.4 default environment', registry: environmentRegistry },
]

test('workspaceDirectory reads both DSH workspace shapes', () => {
  assert.equal(workspaceDirectory(undefined, { path: 'C:\\legacy' }), 'C:\\legacy')
  assert.equal(
    workspaceDirectory(
      { environments: { mainDirectory: id => id === ENVIRONMENT_ID ? '/environment' : '' } },
      { defaultEnvironmentId: ENVIRONMENT_ID, path: '/legacy' },
    ),
    '/environment',
  )
  assert.equal(
    workspaceDirectory(
      {
        environments: {
          mainDirectory() {
            throw new Error('environment missing')
          },
        },
      },
      { defaultEnvironmentId: ENVIRONMENT_ID, path: '/legacy' },
    ),
    '/legacy',
  )
})

test('workspaceDirectory returns null when no directory is readable', () => {
  assert.equal(workspaceDirectory(undefined, { path: '' }), null)
  assert.equal(workspaceDirectory({}, { defaultEnvironmentId: ENVIRONMENT_ID }), null)
  assert.equal(workspaceDirectory({ environments: {} }, { defaultEnvironmentId: ENVIRONMENT_ID }), null)
})

test('workspaceIndex skips workspaces without a directory', () => {
  const index = workspaceIndex({
    list: () => [
      ...legacyRegistry().list(),
      { id: 'broken', title: 'Broken', sessionIds: [] },
    ],
  })
  assert.equal(index.size, 1)
  assert.equal(index.get(workspacePathKey(DIRECTORY)).id, WORKSPACE_ID)
})

test('workspaceIndex keeps the first workspace for a shared main directory', () => {
  const first = { id: 'first', defaultEnvironmentId: 'env-first', sessionIds: [] }
  const second = { id: 'second', defaultEnvironmentId: 'env-second', sessionIds: [] }
  const index = workspaceIndex({
    list: () => [first, second],
    environments: {
      mainDirectory(id) {
        if (id === 'env-first' || id === 'env-second') return DIRECTORY
        throw new Error(`unknown environment: ${id}`)
      },
    },
  })
  assert.equal(index.get(workspacePathKey(DIRECTORY)).id, 'first')
})

for (const model of models) {
  test(`${model.name}: flows resolve against the registered workspace`, async () => {
    const registry = model.registry()
    const resolved = await resolveFlowSessions([flow()], {
      workspaceRegistry: registry,
      sessionQuery: { readTitleSnapshots: async () => [] },
      agents: { get: () => undefined },
      includeTitles: false,
      includeState: false,
    })
    const session = resolved[0].agents[0].sessions[0]
    assert.equal(session.available, true)
    assert.equal(session.error, null)
  })

  test(`${model.name}: flow memberships, bindings, and targets resolve`, () => {
    const registry = model.registry()
    const loaded = { flows: [flow()] }
    const memberships = collectFlowMemberships(loaded, registry)
    const bindings = collectFlowBindings(loaded, registry)
    assert.equal(memberships.get(SESSION_ID)?.length, 1)
    assert.equal(bindings.get(SESSION_ID)?.flow.id, 'flow-1')
    assert.deepEqual(
      findFlowTarget(loaded.flows, 'flow-1', SESSION_ID, registry),
      {
        ok: true,
        flow: loaded.flows[0],
        agent: loaded.flows[0].agents[0],
        session: loaded.flows[0].agents[0].sessions[0],
      },
    )
  })

  test(`${model.name}: catalog exposes the workspace directory`, async () => {
    const registry = model.registry()
    const catalog = await listFlowCatalog({
      workspaceRegistry: registry,
      sessionQuery: {
        readTitleSnapshots: async () => [
          { status: 'fulfilled', sessionId: SESSION_ID, value: { title: { title: 'Session title' } } },
        ],
      },
      get: () => undefined,
      logger: {},
    })
    assert.equal(catalog.workspaces[0].path, DIRECTORY)
    assert.equal(catalog.workspaces[0].sessions[0].agentPreset, 'base')
    assert.equal(catalog.workspaces[0].sessions[0].title, 'Session title')
  })
}
