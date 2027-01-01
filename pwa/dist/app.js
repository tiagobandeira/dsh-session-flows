const API = '/api/session-flows'
const PWA = '/session-flows-app'
const PAIRING = {
  request: '/pairing/request',
  status: '/pairing/status',
  cancel: '/pairing/cancel',
}

const $ = id => document.getElementById(id)

let deferredPrompt = null
let eventSource = null
let eventsConnected = false
let pairing = null
let pairingSequence = 0

function setRow(id, text, tone) {
  const node = $(id)
  if (node === null) return
  node.textContent = text
  node.dataset.tone = tone
}

function setPill(text, tone) {
  const node = $('connection-pill')
  if (node === null) return
  node.textContent = text
  node.dataset.tone = tone
}

function setMessage(text) {
  const node = $('connection-message')
  if (node === null) return
  node.textContent = text
}

function setAuthMessage(text) {
  const node = $('auth-message')
  if (node === null) return
  node.textContent = text
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

function updateInstallUi() {
  const installed = isStandalone()
  const status = $('install-status')
  const button = $('install-button')
  const iosHint = $('ios-hint')
  if (status === null || button === null || iosHint === null) return
  if (installed) {
    status.textContent = 'Instalado. Abra pelo ícone na tela inicial.'
    button.hidden = true
    iosHint.hidden = true
    return
  }
  if (deferredPrompt !== null) {
    status.textContent = 'Pronto para instalar.'
    button.hidden = false
    iosHint.hidden = true
    return
  }
  if (isIos()) {
    status.textContent = 'Instale pela opção do Safari.'
    button.hidden = true
    iosHint.hidden = false
    return
  }
  status.textContent = 'Use o menu do navegador para instalar.'
  button.hidden = true
  iosHint.hidden = true
}

function renderFlows(flows) {
  const list = $('flow-list')
  const empty = $('flows-empty')
  const count = $('flow-count')
  if (list === null || empty === null || count === null) return
  list.replaceChildren()
  if (!Array.isArray(flows) || flows.length === 0) {
    empty.hidden = false
    count.textContent = ''
    return
  }
  empty.hidden = true
  count.textContent = flows.length === 1 ? '1 fluxo' : `${flows.length} fluxos`
  for (const flow of flows) {
    const item = document.createElement('li')
    item.className = 'flow'
    const name = document.createElement('strong')
    name.textContent = typeof flow?.name === 'string' && flow.name !== '' ? flow.name : 'Fluxo sem nome'
    const detail = document.createElement('span')
    const agents = Array.isArray(flow?.agents) ? flow.agents.length : 0
    detail.textContent = agents === 1 ? '1 contato' : `${agents} contatos`
    item.append(name, detail)
    list.append(item)
  }
}

function showAuth() {
  const card = $('auth-card')
  const sections = $('app-sections')
  if (card !== null) card.hidden = false
  if (sections !== null) sections.hidden = true
}

function showApp() {
  const card = $('auth-card')
  const sections = $('app-sections')
  if (card !== null) card.hidden = true
  if (sections !== null) sections.hidden = false
  updateInstallUi()
  ensureEvents()
}

function disconnectEvents() {
  eventsConnected = false
  if (eventSource !== null) {
    eventSource.close()
    eventSource = null
  }
}

function ensureEvents() {
  if (eventsConnected) return
  eventsConnected = true
  connectEvents()
}

function authFailure() {
  disconnectEvents()
  stopPairing()
  showAuth()
  resetPairingUi()
  setAuthMessage('A sessão do DSH expirou. Pareie este dispositivo novamente.')
}

async function loadFlows() {
  try {
    const response = await fetch(API, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (response.status === 401 || response.status === 403) {
      authFailure()
      return
    }
    const text = await response.text()
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      authFailure()
      return
    }
    if (!response.ok) {
      setRow('auth-status', 'autenticada', 'ok')
      setRow('api-status', 'erro', 'error')
      setPill('Erro na API', 'error')
      setMessage(typeof payload?.error === 'string' ? `A API respondeu: ${payload.error}` : 'A API respondeu com erro.')
      showApp()
      return
    }
    setRow('auth-status', 'autenticada', 'ok')
    setRow('api-status', 'conectada', 'ok')
    setPill('Conectado', 'ok')
    setMessage('')
    renderFlows(payload?.flows)
    showApp()
  } catch {
    setRow('api-status', 'offline', 'error')
    setPill('Offline', 'error')
    setMessage('Não foi possível falar com o DSH. Verifique se o Tailscale e o host Web estão ativos.')
    showApp()
  }
}

function connectEvents() {
  if (!('EventSource' in window)) {
    setRow('sse-status', 'indisponível', 'error')
    return
  }
  if (eventSource !== null) eventSource.close()
  setRow('sse-status', 'conectando…', 'pending')
  eventSource = new EventSource(`${API}/events`, { withCredentials: true })
  eventSource.addEventListener('open', () => {
    setRow('sse-status', 'conectado', 'ok')
  })
  eventSource.addEventListener('error', () => {
    setRow('sse-status', 'reconectando…', 'pending')
  })
  eventSource.addEventListener('message', (event) => {
    let payload
    try {
      payload = JSON.parse(event.data)
    } catch {
      return
    }
    if (payload?.type === 'flows') void loadFlows()
    setRow('sse-status', 'recebendo eventos', 'ok')
    setMessage(`Último evento: ${payload?.type ?? 'desconhecido'} · ${new Date().toLocaleTimeString()}`)
  })
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    setRow('sw-status', 'indisponível', 'error')
    return
  }
  try {
    await navigator.serviceWorker.register(`${PWA}/sw.js`, { scope: `${PWA}/` })
    await navigator.serviceWorker.ready
    setRow('sw-status', 'ativo', 'ok')
  } catch {
    setRow('sw-status', 'erro', 'error')
  }
}

function newPairingCredential() {
  const id = window.crypto.randomUUID()
  const bytes = window.crypto.getRandomValues(new Uint8Array(32))
  const secret = window.btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '')
  return { id, secret }
}

function clearPairingTimers(state) {
  if (state === null) return
  if (state.pollTimer !== null) clearTimeout(state.pollTimer)
  if (state.countdownTimer !== null) clearInterval(state.countdownTimer)
  state.pollTimer = null
  state.countdownTimer = null
}

function stopPairing() {
  if (pairing === null) return
  pairing.stopped = true
  clearPairingTimers(pairing)
  pairing = null
}

function resetPairingUi() {
  const panel = $('pair-panel')
  const request = $('pair-request')
  const cancel = $('pair-cancel')
  const code = $('pair-code')
  if (panel !== null) panel.hidden = true
  if (request !== null) {
    request.hidden = false
    request.disabled = false
  }
  if (cancel !== null) cancel.hidden = true
  if (code !== null) code.textContent = ''
  const status = $('pair-status')
  if (status !== null) status.textContent = ''
  const countdown = $('pair-countdown')
  if (countdown !== null) countdown.textContent = ''
  setAuthMessage('')
}

function failPairing(message) {
  stopPairing()
  resetPairingUi()
  setAuthMessage(message)
}

function updatePairCountdown(state) {
  if (pairing !== state || state.stopped) return
  const remaining = Math.max(0, state.deadline - Date.now())
  const seconds = Math.ceil(remaining / 1000)
  const countdown = $('pair-countdown')
  if (countdown !== null) {
    countdown.textContent = `Expira em ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  }
  if (remaining <= 0) {
    failPairing('O código expirou. Gere um novo.')
  }
}

function schedulePairingPoll(state) {
  clearTimeout(state.pollTimer)
  state.pollTimer = setTimeout(() => { void pollPairing(state) }, state.pollInterval)
}

async function completePairing(state) {
  if (pairing !== state || state.stopped) return
  stopPairing()
  resetPairingUi()
  await loadFlows()
}

async function pollPairing(state) {
  if (pairing !== state || state.stopped) return
  try {
    const response = await fetch(PAIRING.status, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(state.credential),
    })
    if (pairing !== state || state.stopped) return
    const text = await response.text()
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      payload = undefined
    }
    if (response.status === 429 || response.status >= 500) {
      const status = $('pair-status')
      if (status !== null) status.textContent = 'Tentando novamente…'
      state.pollInterval = Math.min(10_000, state.pollInterval * 2)
      schedulePairingPoll(state)
      return
    }
    if (!response.ok) {
      failPairing('Não foi possível consultar o pareamento. Gere um novo código.')
      return
    }
    const status = payload?.status
    if (status === 'pending') {
      schedulePairingPoll(state)
      return
    }
    if (status === 'completed') {
      await completePairing(state)
      return
    }
    if (status === 'denied') {
      failPairing('O pareamento foi negado no DSH Web.')
      return
    }
    if (status === 'expired') {
      failPairing('O código expirou. Gere um novo.')
      return
    }
    if (status === 'cancelled') {
      failPairing('O pareamento foi cancelado.')
      return
    }
    failPairing('Resposta inesperada do DSH. Tente novamente.')
  } catch {
    if (pairing !== state || state.stopped) return
    const status = $('pair-status')
    if (status !== null) status.textContent = 'Sem conexão; tentando novamente…'
    state.pollInterval = Math.min(10_000, state.pollInterval * 2)
    schedulePairingPoll(state)
  }
}

async function beginPairing() {
  if (pairing !== null) return
  const credential = newPairingCredential()
  const state = {
    credential,
    stopped: false,
    pollTimer: null,
    countdownTimer: null,
    deadline: 0,
    pollInterval: 2000,
  }
  pairing = state
  const sequence = ++pairingSequence
  const request = $('pair-request')
  const panel = $('pair-panel')
  const cancel = $('pair-cancel')
  const status = $('pair-status')
  if (request !== null) {
    request.hidden = true
    request.disabled = true
  }
  if (panel !== null) panel.hidden = false
  if (cancel !== null) cancel.hidden = true
  if (status !== null) status.textContent = 'Solicitando pareamento…'
  setAuthMessage('')
  try {
    const response = await fetch(PAIRING.request, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(credential),
    })
    if (pairing !== state || state.stopped || sequence !== pairingSequence) return
    const text = await response.text()
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      payload = undefined
    }
    if (!response.ok || payload === undefined) {
      failPairing('Não foi possível iniciar o pareamento. Verifique o Tailscale e o DSH Web.')
      return
    }
    const code = payload.code
    const expiresInMs = Number(payload.expiresInMs)
    const pollIntervalMs = Number(payload.pollIntervalMs)
    if (
      typeof code !== 'string'
      || !/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/u.test(code)
      || !Number.isSafeInteger(expiresInMs)
      || expiresInMs <= 0
      || !Number.isSafeInteger(pollIntervalMs)
      || pollIntervalMs <= 0
    ) {
      failPairing('O DSH devolveu um código de pareamento inválido. Tente novamente.')
      return
    }
    state.deadline = Date.now() + expiresInMs
    state.pollInterval = pollIntervalMs
    const codeNode = $('pair-code')
    if (codeNode !== null) codeNode.textContent = `${code.slice(0, 4)} ${code.slice(4)}`
    if (cancel !== null) cancel.hidden = false
    if (status !== null) {
      status.textContent = 'Aguardando aprovação no DSH Web do PC em Settings → Remote connection → Pairing requests.'
    }
    updatePairCountdown(state)
    state.countdownTimer = setInterval(() => { updatePairCountdown(state) }, 1000)
    schedulePairingPoll(state)
  } catch {
    if (pairing !== state || state.stopped || sequence !== pairingSequence) return
    failPairing('Não foi possível falar com o DSH. Verifique o Tailscale e o host Web.')
  }
}

async function cancelPairing() {
  const state = pairing
  if (state === null) return
  const credential = state.credential
  stopPairing()
  resetPairingUi()
  setAuthMessage('Pareamento cancelado.')
  try {
    await fetch(PAIRING.cancel, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(credential),
    })
  } catch {
    // The request expires by itself on the Host.
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  deferredPrompt = event
  updateInstallUi()
})

window.addEventListener('appinstalled', () => {
  deferredPrompt = null
  updateInstallUi()
  setMessage('Aplicativo instalado.')
})

$('install-button')?.addEventListener('click', async () => {
  if (deferredPrompt === null) return
  const prompt = deferredPrompt
  deferredPrompt = null
  await prompt.prompt()
  await prompt.userChoice.catch(() => null)
  updateInstallUi()
})

$('pair-request')?.addEventListener('click', () => { void beginPairing() })
$('pair-cancel')?.addEventListener('click', () => { void cancelPairing() })

const openDsh = document.querySelector('.open-dsh')
if (openDsh !== null && window.location.port !== '') {
  openDsh.href = `${window.location.protocol}//${window.location.hostname}/`
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || pairing === null) return
  clearTimeout(pairing.pollTimer)
  pairing.pollTimer = null
  void pollPairing(pairing)
})

updateInstallUi()
registerServiceWorker()
void loadFlows()
