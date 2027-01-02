import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  fetchPushStatus,
  registerPushSubscription,
  savePushPreferences,
  sendTestPush,
} from './api'
import { newId } from './ids'
import type {
  AuthStatus,
  PushCategories,
  PushCategory,
  PushDevice,
  PushPreferencesPatch,
} from './types'

export type PushUiStatus = 'loading' | 'off' | 'active' | 'blocked' | 'unavailable' | 'error'
export type PushUnsupportedReason = 'insecure' | 'ios-install' | 'unavailable'
export type PushSummaryTone = 'muted' | 'green' | 'amber' | 'danger'
export type PushTestState = 'idle' | 'sending' | 'sent' | 'failed'

export interface PushSummary {
  status: PushUiStatus
  label: string
  tone: PushSummaryTone
  icon: 'bell' | 'bell-off'
}

export interface BrowserPushState {
  available: boolean
  reason: PushUnsupportedReason | null
  permission: NotificationPermission | 'unsupported'
}

export interface PushController {
  clientId: string
  status: PushUiStatus
  reason: PushUnsupportedReason | null
  permission: NotificationPermission | 'unsupported'
  device: PushDevice | null
  summary: PushSummary
  busy: 'enable' | 'disable' | null
  loading: boolean
  refreshing: boolean
  loadError: boolean
  actionError: string | null
  testState: PushTestState
  onboardingOpen: boolean
  refresh: () => Promise<void>
  enable: () => Promise<void>
  disable: () => Promise<void>
  setCategory: (kind: PushCategory, value: boolean) => void
  setFlowMuted: (flowId: string, muted: boolean) => Promise<void>
  sendTest: () => Promise<void>
  dismissOnboarding: () => void
}

const CLIENT_ID_KEY = 'session-flows-pwa:push-client'
const ONBOARDED_KEY = 'session-flows-pwa:push-onboarded'
const CLIENT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/

let memoryClientId: string | null = null

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Private browsing/storage limits only affect local preferences.
  }
}

function getOrCreateClientId(): string {
  const stored = storageGet(CLIENT_ID_KEY)
  if (stored !== null && CLIENT_ID_PATTERN.test(stored)) return stored
  if (memoryClientId !== null) return memoryClientId
  const created = newId()
  memoryClientId = created
  storageSet(CLIENT_ID_KEY, created)
  return created
}

function isIos(): boolean {
  const platform = navigator.platform.toLocaleLowerCase()
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (platform === 'macintel' && navigator.maxTouchPoints > 1)
}

function isStandalone(): boolean {
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches
    || navigatorWithStandalone.standalone === true
}

export function readBrowserPushState(): BrowserPushState {
  const permission: NotificationPermission | 'unsupported' = 'Notification' in window
    ? Notification.permission
    : 'unsupported'
  const secure = window.isSecureContext !== false
  if (!secure) return { available: false, reason: 'insecure', permission }
  const ios = isIos()
  if (ios && !isStandalone()) return { available: false, reason: 'ios-install', permission }
  const available = 'Notification' in window
    && permission !== 'unsupported'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
  return {
    available,
    reason: available ? null : 'unavailable',
    permission,
  }
}

function urlBase64ToUint8Array(value: string): Uint8Array {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = `${value}${padding}`.replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index)
  }
  return output
}

function bytesOf(value: ArrayBuffer | ArrayBufferView | null | undefined): Uint8Array | null {
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  }
  return null
}

function sameKey(subscription: PushSubscription, expected: Uint8Array): boolean {
  const actual = bytesOf(subscription.options.applicationServerKey)
  if (actual === null || actual.length !== expected.length) return false
  for (let index = 0; index < expected.length; index += 1) {
    if (actual[index] !== expected[index]) return false
  }
  return true
}

async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/session-flows-app/')
  if (existing === undefined) {
    await navigator.serviceWorker.register('/session-flows-app/sw.js', { scope: '/session-flows-app/' })
  }
  return navigator.serviceWorker.ready
}

async function ensureBrowserSubscription(publicKey: string): Promise<PushSubscription> {
  const registration = await serviceWorkerRegistration()
  const applicationServerKey = urlBase64ToUint8Array(publicKey)
  let subscription = await registration.pushManager.getSubscription()
  if (subscription !== null && !sameKey(subscription, applicationServerKey)) {
    await subscription.unsubscribe()
    subscription = null
  }
  if (subscription !== null) return subscription
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  })
}

export function usePush(auth: AuthStatus): PushController {
  const [clientId] = useState(getOrCreateClientId)
  const [browser, setBrowser] = useState<BrowserPushState>(() => readBrowserPushState())
  const [device, setDevice] = useState<PushDevice | null>(null)
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'enable' | 'disable' | null>(null)
  const [testState, setTestState] = useState<PushTestState>('idle')
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const mountedRef = useRef(true)
  const refreshInFlight = useRef<Promise<void> | null>(null)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadStatus = useCallback((showRefreshing: boolean): Promise<void> => {
    if (auth !== 'authenticated') return Promise.resolve()
    if (refreshInFlight.current !== null) return refreshInFlight.current
    const nextBrowser = readBrowserPushState()
    setBrowser(nextBrowser)
    if (!nextBrowser.available) {
      if (mountedRef.current) {
        setDevice(null)
        setLoading(false)
        setRefreshing(false)
        setLoadError(false)
      }
      return Promise.resolve()
    }
    if (showRefreshing) setRefreshing(true)
    const run = (async () => {
      try {
        const response = await fetchPushStatus(clientId)
        if (!mountedRef.current) return
        setPublicKey(response.publicKey)
        setDevice(response.device)
        setLoadError(false)
      } catch {
        if (mountedRef.current) setLoadError(true)
      } finally {
        if (mountedRef.current) {
          setLoading(false)
          setRefreshing(false)
        }
        refreshInFlight.current = null
      }
    })()
    refreshInFlight.current = run
    return run
  }, [auth, clientId])

  useEffect(() => {
    if (auth !== 'authenticated') {
      setDevice(null)
      setPublicKey(null)
      setLoading(true)
      setRefreshing(false)
      setLoadError(false)
      setActionError(null)
      setTestState('idle')
      setOnboardingOpen(false)
      return
    }
    setLoading(true)
    void loadStatus(false)
  }, [auth, loadStatus])

  useEffect(() => {
    if (auth !== 'authenticated') return
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void loadStatus(false)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [auth, loadStatus])

  const refresh = useCallback(async () => {
    setActionError(null)
    await loadStatus(true)
  }, [loadStatus])

  const summary = useMemo<PushSummary>(() => {
    if (auth !== 'authenticated' || loading) {
      return { status: 'loading', label: 'Carregando…', tone: 'muted', icon: 'bell-off' }
    }
    if (!browser.available) {
      if (browser.reason === 'insecure') {
        return { status: 'unavailable', label: 'Não disponível neste endereço', tone: 'amber', icon: 'bell-off' }
      }
      if (browser.reason === 'ios-install') {
        return { status: 'unavailable', label: 'Instale na Tela de Início', tone: 'amber', icon: 'bell-off' }
      }
      return { status: 'unavailable', label: 'Não disponível neste navegador', tone: 'amber', icon: 'bell-off' }
    }
    if (browser.permission === 'denied') {
      return { status: 'blocked', label: 'Permissão bloqueada', tone: 'danger', icon: 'bell-off' }
    }
    if (loadError && device === null) {
      return { status: 'error', label: 'Não foi possível ativar · tentar de novo', tone: 'danger', icon: 'bell-off' }
    }
    if (device?.enabled === true && device.hasSubscription && browser.permission === 'granted') {
      return { status: 'active', label: 'Ativas neste aparelho', tone: 'green', icon: 'bell' }
    }
    return { status: 'off', label: 'Desligadas', tone: 'muted', icon: 'bell-off' }
  }, [auth, browser, device, loadError, loading])

  const enable = useCallback(async () => {
    if (auth !== 'authenticated') return
    const nextBrowser = readBrowserPushState()
    setBrowser(nextBrowser)
    if (!nextBrowser.available || nextBrowser.permission === 'denied') return
    setBusy('enable')
    setActionError(null)
    setTestState('idle')
    try {
      let permission: NotificationPermission | 'unsupported' = nextBrowser.permission
      if (permission === 'default') {
        permission = await Notification.requestPermission()
        setBrowser(readBrowserPushState())
      }
      if (permission !== 'granted') return

      let key = publicKey
      let knownDevice = device
      if (key === null || knownDevice === null) {
        const response = await fetchPushStatus(clientId)
        key = response.publicKey
        knownDevice = response.device
        if (!mountedRef.current) return
        setPublicKey(key)
        setDevice(knownDevice)
      }
      const subscription = await ensureBrowserSubscription(key)
      const updated = await registerPushSubscription(clientId, subscription.toJSON())
      if (!mountedRef.current) return
      setDevice(updated)
      setLoadError(false)
      if (storageGet(ONBOARDED_KEY) !== '1') {
        storageSet(ONBOARDED_KEY, '1')
        setOnboardingOpen(true)
      }
    } catch {
      if (mountedRef.current) {
        setActionError('Não foi possível ativar as notificações. Tente novamente.')
      }
    } finally {
      if (mountedRef.current) {
        setBrowser(readBrowserPushState())
        setBusy(null)
      }
    }
  }, [auth, clientId, device, publicKey])

  const disable = useCallback(async () => {
    if (auth !== 'authenticated' || device === null) return
    setBusy('disable')
    setActionError(null)
    setTestState('idle')
    try {
      await writeQueue.current
      const updated = await savePushPreferences(clientId, { enabled: false })
      if (mountedRef.current) setDevice(updated)
    } catch {
      if (mountedRef.current) {
        setActionError('Não foi possível desligar as notificações. Tente novamente.')
      }
    } finally {
      if (mountedRef.current) setBusy(null)
    }
  }, [auth, clientId, device])

  const queuePreferences = useCallback((patch: PushPreferencesPatch) => {
    const run = writeQueue.current.then(async () => {
      try {
        await savePushPreferences(clientId, patch)
        if (mountedRef.current) setActionError(null)
      } catch {
        if (!mountedRef.current) return
        setActionError('Não foi possível salvar a alteração. Tente novamente.')
        try {
          const response = await fetchPushStatus(clientId)
          if (mountedRef.current) setDevice(response.device)
        } catch {
          // The next manual refresh will reconcile the UI.
        }
      }
    })
    writeQueue.current = run.then(() => undefined)
  }, [clientId])

  const setCategory = useCallback((kind: PushCategory, value: boolean) => {
    if (device === null || device.enabled !== true) return
    setDevice({ ...device, categories: { ...device.categories, [kind]: value } })
    setActionError(null)
    queuePreferences({ categories: { [kind]: value } })
  }, [device, queuePreferences])

  const setFlowMuted = useCallback(async (flowId: string, muted: boolean): Promise<void> => {
    if (device === null || device.enabled !== true) return
    const mutedFlowIds = muted
      ? [...new Set([...device.mutedFlowIds, flowId])]
      : device.mutedFlowIds.filter(id => id !== flowId)
    setDevice({ ...device, mutedFlowIds })
    setActionError(null)
    queuePreferences({ mutedFlowIds })
    await writeQueue.current
  }, [device, queuePreferences])

  const sendTest = useCallback(async () => {
    if (auth !== 'authenticated' || device?.enabled !== true) return
    setTestState('sending')
    setActionError(null)
    try {
      await sendTestPush(clientId)
      if (mountedRef.current) setTestState('sent')
    } catch {
      if (mountedRef.current) setTestState('failed')
    }
  }, [auth, clientId, device])

  const dismissOnboarding = useCallback(() => {
    setOnboardingOpen(false)
  }, [])

  const status = summary.status
  return {
    clientId,
    status,
    reason: browser.reason,
    permission: browser.permission,
    device,
    summary,
    busy,
    loading,
    refreshing,
    loadError,
    actionError,
    testState,
    onboardingOpen,
    refresh,
    enable,
    disable,
    setCategory,
    setFlowMuted,
    sendTest,
    dismissOnboarding,
  }
}

export const DEFAULT_PUSH_CATEGORIES: PushCategories = {
  dshPermission: true,
  pluginAuthorization: true,
  reply: true,
}
