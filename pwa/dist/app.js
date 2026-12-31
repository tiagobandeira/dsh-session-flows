const API = '/api/session-flows'
const PWA = '/session-flows-app'

const $ = id => document.getElementById(id)

let deferredPrompt = null
let eventSource = null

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

function authFailure() {
  setRow('auth-status', 'expirada', 'error')
  setRow('api-status', 'bloqueada', 'error')
  setPill('Sem sessão', 'error')
  setMessage('A sessão do DSH expirou. Abra o DSH Web neste navegador, faça o pareamento e tente novamente.')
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
      return
    }
    setRow('auth-status', 'autenticada', 'ok')
    setRow('api-status', 'conectada', 'ok')
    setPill('Conectado', 'ok')
    setMessage('')
    renderFlows(payload?.flows)
  } catch (error) {
    setRow('api-status', 'offline', 'error')
    setPill('Offline', 'error')
    setMessage('Não foi possível falar com o DSH. Verifique se o Tailscale e o host Web estão ativos.')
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

updateInstallUi()
registerServiceWorker()
void loadFlows()
connectEvents()
