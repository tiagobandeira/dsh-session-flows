import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { createPushNotifier } from '../lib/push-notifier.js'
import { createPushStore } from '../lib/push-store.js'

function createFakePush(failFor = () => false) {
  const sends = []
  return {
    sends,
    generateVAPIDKeys() {
      return { publicKey: 'test-public-key', privateKey: 'test-private-key' }
    },
    async sendNotification(subscription, payload, options) {
      sends.push({ subscription, payload: JSON.parse(payload), options })
      if (failFor(subscription)) {
        const error = new Error('subscription expired')
        error.statusCode = 410
        throw error
      }
      return { statusCode: 201 }
    },
  }
}

function subscription(name) {
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    expirationTime: null,
    keys: { p256dh: `p256dh-${name}`, auth: `auth-${name}` },
  }
}

async function setup(t, options = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'session-flows-push-'))
  const webPush = createFakePush(options.failFor)
  const store = createPushStore({ flowsDirectory: directory, webPush })
  await store.ready
  const descriptions = new Map([
    ['session-front', { flowId: 'flow-a', flowIds: ['flow-a'], flowName: 'Teste DSH Manager', agentName: 'Frontend DSH' }],
    ['session-loja', { flowId: 'flow-b', flowIds: ['flow-b'], flowName: 'Loja Aurora', agentName: 'Frontend DSH' }],
  ])
  const notifier = createPushNotifier({
    store,
    webPush,
    describeSession: async (sessionId) => descriptions.get(sessionId) ?? {
      flowId: null,
      flowIds: [],
      flowName: null,
      agentName: 'Sessão do DSH',
    },
    timing: { approval: 5, action: 5, reply: 5 },
  })
  t.after(async () => {
    notifier.dispose()
    store.dispose()
    await rm(directory, { recursive: true, force: true })
  })
  return { directory, webPush, store, notifier }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function waitFor(predicate, timeoutMs = 500) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (predicate()) return true
    await sleep(5)
  }
  return predicate()
}

function replyEvents(notifier, { sessionId, requestId, turn = 1, text = 'Pronto.' }) {
  notifier.expectReply({
    requestId,
    sessionId,
    flowId: sessionId === 'session-loja' ? 'flow-b' : 'flow-a',
    flowName: sessionId === 'session-loja' ? 'Loja Aurora' : 'Teste DSH Manager',
    agentName: 'Frontend DSH',
  })
  notifier.observeSessionEvent({ id: sessionId }, { type: 'turn/start', data: { turn } })
  notifier.observeSessionEvent({ id: sessionId }, {
    type: 'user/message',
    data: { source: { kind: 'user', rpcId: requestId } },
  })
  notifier.observeSessionEvent({ id: sessionId }, {
    type: 'assistant/message',
    data: { turn, message: { content: [{ type: 'text', text }] } },
  })
  notifier.observeSessionEvent({ id: sessionId }, {
    type: 'turn/end',
    data: { turn, reason: { kind: 'completed' } },
  })
}

test('push store persists VAPID keys, subscriptions and preferences per device', async (t) => {
  const { directory, store, webPush } = await setup(t)

  const initial = await store.status('device-a')
  assert.equal(initial.publicKey, 'test-public-key')
  assert.equal(initial.device.enabled, false)
  assert.equal(initial.device.hasSubscription, false)
  assert.equal(JSON.stringify(initial).includes('test-private-key'), false)

  const subscribed = await store.subscribe('device-a', subscription('a'))
  assert.equal(subscribed.enabled, true)
  assert.equal(subscribed.hasSubscription, true)

  await store.updatePreferences('device-a', {
    categories: { reply: false },
    mutedFlowIds: ['flow-a', 'flow-a', ' flow-b ', ''],
  })
  const status = await store.status('device-a')
  assert.equal(status.device.categories.dshPermission, true)
  assert.equal(status.device.categories.reply, false)
  assert.deepEqual(status.device.mutedFlowIds, ['flow-a', 'flow-b'])

  const raw = JSON.parse(await readFile(path.join(directory, '.state', 'push.json'), 'utf8'))
  assert.equal(raw.version, 1)
  assert.equal(raw.vapid.publicKey, 'test-public-key')
  assert.equal(raw.devices['device-a'].subscription.keys.auth, 'auth-a')
  assert.equal(Object.keys(webPush.sends).length, 0)

  const reloaded = createPushStore({ flowsDirectory: directory, webPush })
  t.after(() => reloaded.dispose())
  const reloadedStatus = await reloaded.status('device-a')
  assert.equal(reloadedStatus.device.enabled, true)
  assert.equal(reloadedStatus.device.categories.reply, false)
  assert.deepEqual(reloadedStatus.device.mutedFlowIds, ['flow-a', 'flow-b'])
})

test('push store rejects unsupported endpoints', async (t) => {
  const { store } = await setup(t)
  await assert.rejects(
    () => store.subscribe('device-a', {
      endpoint: 'http://127.0.0.1/private',
      expirationTime: null,
      keys: { p256dh: 'x', auth: 'y' },
    }),
    /push-subscription-invalid/,
  )
})

test('reply notifications respect category, muted flow and active conversation', async (t) => {
  const { webPush, store, notifier } = await setup(t)
  await store.subscribe('device-a', subscription('a'))
  await store.subscribe('device-b', subscription('b'))
  await store.subscribe('device-c', subscription('c'))
  await store.updatePreferences('device-b', { mutedFlowIds: ['flow-a'] })
  await store.updatePreferences('device-c', { categories: { reply: false } })

  replyEvents(notifier, { sessionId: 'session-front', requestId: 'chat-1' })
  assert.equal(await waitFor(() => webPush.sends.length === 1), true)
  assert.equal(webPush.sends[0].subscription.endpoint, subscription('a').endpoint)
  assert.equal(webPush.sends[0].payload.kind, 'reply')
  assert.equal(webPush.sends[0].payload.title, 'Frontend DSH respondeu')
  assert.equal(webPush.sends[0].payload.body, 'Teste DSH Manager · toque para abrir a conversa.')
  assert.equal(webPush.sends[0].payload.data.target, 'conversation')

  store.updatePresence('device-a', { visible: true, view: 'conversation', flowId: 'flow-a', sessionId: 'session-front' })
  replyEvents(notifier, { sessionId: 'session-front', requestId: 'chat-2', turn: 2 })
  await sleep(30)
  assert.equal(webPush.sends.length, 1)
})

test('permission notifications wait, cancel on decision and respect the approvals screen', async (t) => {
  const { webPush, store, notifier } = await setup(t)
  await store.subscribe('device-a', subscription('a'))

  notifier.observeSessionEvent({ id: 'session-loja' }, {
    type: 'approval/asked', data: { id: 'approval-1', toolName: 'bash' },
  })
  assert.equal(await waitFor(() => webPush.sends.length === 1), true)
  const sent = webPush.sends[0].payload
  assert.equal(sent.kind, 'dshPermission')
  assert.equal(sent.title, 'DSH · permissão necessária')
  assert.equal(sent.body, 'Frontend DSH aguarda sua permissão para continuar em Loja Aurora.')
  assert.equal(sent.data.target, 'dsh')
  assert.equal(sent.tag, 'dsh-approval:approval-1')

  notifier.observeSessionEvent({ id: 'session-loja' }, {
    type: 'approval/asked', data: { id: 'approval-2', toolName: 'bash' },
  })
  notifier.observeSessionEvent({ id: 'session-loja' }, {
    type: 'approval/decided', data: { id: 'approval-2', outcome: 'allowed-once' },
  })
  await sleep(30)
  assert.equal(webPush.sends.length, 1)

  store.updatePresence('device-a', { visible: true, view: 'approvals', flowId: 'flow-b', sessionId: null })
  notifier.observeSessionEvent({ id: 'session-loja' }, {
    type: 'approval/asked', data: { id: 'approval-3', toolName: 'bash' },
  })
  await sleep(30)
  assert.equal(webPush.sends.length, 1)

  store.updatePresence('device-a', { visible: true, view: 'conversations', flowId: 'flow-b', sessionId: null })
  notifier.observeSessionEvent({ id: 'session-loja' }, {
    type: 'approval/asked', data: { id: 'approval-4', toolName: 'bash' },
  })
  assert.equal(await waitFor(() => webPush.sends.length === 2), true)
})

test('plugin authorizations notify only while pending', async (t) => {
  const { webPush, store, notifier } = await setup(t)
  await store.subscribe('device-a', subscription('a'))

  notifier.onPluginAction({
    id: 'action-1',
    flowId: 'flow-a',
    sourceAgentName: 'Gerenciamento DSH',
    targetAgentName: 'Frontend DSH',
  })
  assert.equal(await waitFor(() => webPush.sends.length === 1), true)
  const sent = webPush.sends[0].payload
  assert.equal(sent.kind, 'pluginAuthorization')
  assert.equal(sent.title, 'Session flows · autorização pendente')
  assert.equal(sent.body, 'Gerenciamento DSH quer pedir uma ação a Frontend DSH.')
  assert.equal(sent.data.target, 'approvals')
  assert.equal(sent.data.actionId, 'action-1')

  notifier.onPluginAction({
    id: 'action-2',
    flowId: 'flow-a',
    sourceAgentName: 'Gerenciamento DSH',
    targetAgentName: 'Frontend DSH',
  })
  notifier.onPluginActionSettled('action-2')
  await sleep(30)
  assert.equal(webPush.sends.length, 1)
})

test('test notifications use the selected device', async (t) => {
  const { webPush, store, notifier } = await setup(t)
  await store.subscribe('device-a', subscription('a'))
  await notifier.sendTest('device-a')
  assert.equal(webPush.sends.length, 1)
  assert.equal(webPush.sends[0].subscription.endpoint, subscription('a').endpoint)
  assert.equal(webPush.sends[0].payload.kind, 'test')
  assert.equal(webPush.sends[0].payload.title, 'Teste do Session flows')
  assert.equal(webPush.sends[0].payload.data.target, 'notifications')
  await assert.rejects(() => notifier.sendTest('device-unknown'), /push-not-enabled/)
})

test('expired push subscriptions are removed after a 410 response', async (t) => {
  const { webPush, store, notifier } = await setup(t, {
    failFor: target => target.endpoint.endsWith('/a'),
  })
  await store.subscribe('device-a', subscription('a'))
  replyEvents(notifier, { sessionId: 'session-front', requestId: 'chat-expire' })
  assert.equal(await waitFor(() => webPush.sends.length === 1), true)
  await sleep(40)
  const device = await store.getDevice('device-a')
  assert.equal(device.subscription, null)
  assert.equal(device.preferences.enabled, false)
})
