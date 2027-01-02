import { useEffect, useRef, useState } from 'react'
import {
  PairingError,
  cancelPairing,
  pollPairing,
  requestPairing,
} from './api'
import { newId } from './ids'
import type { PairingCredential } from './types'

interface PairingScreenProps {
  onAuthenticated: () => void
}

interface PairingState {
  credential: PairingCredential
  stopped: boolean
  pollTimer: ReturnType<typeof setTimeout> | null
  countdownTimer: ReturnType<typeof setInterval> | null
  deadline: number
  pollInterval: number
}

type Stage = 'idle' | 'requesting' | 'waiting'

function newCredential(): PairingCredential {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const secret = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '')
  return { id: newId(), secret }
}

export function PairingScreen({ onAuthenticated }: PairingScreenProps) {
  const [stage, setStage] = useState<Stage>('idle')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [countdown, setCountdown] = useState('')
  const pairRef = useRef<PairingState | null>(null)

  function stopPairing() {
    const current = pairRef.current
    if (current === null) return
    current.stopped = true
    if (current.pollTimer !== null) clearTimeout(current.pollTimer)
    if (current.countdownTimer !== null) clearInterval(current.countdownTimer)
    pairRef.current = null
  }

  function finishWithError(error: string) {
    stopPairing()
    setStage('idle')
    setCode('')
    setCountdown('')
    setMessage(error)
  }

  function schedulePoll(state: PairingState) {
    if (state.stopped || pairRef.current !== state) return
    if (state.pollTimer !== null) clearTimeout(state.pollTimer)
    state.pollTimer = setTimeout(() => { void poll(state) }, state.pollInterval)
  }

  async function complete(state: PairingState) {
    if (pairRef.current !== state || state.stopped) return
    stopPairing()
    setStage('idle')
    setCode('')
    setCountdown('')
    onAuthenticated()
  }

  async function poll(state: PairingState) {
    if (state.stopped || pairRef.current !== state) return
    try {
      const result = await pollPairing(state.credential)
      if (state.stopped || pairRef.current !== state) return
      if (result.status === 'completed') {
        await complete(state)
        return
      }
      if (result.status === 'pending') {
        schedulePoll(state)
        return
      }
      if (result.status === 'denied') {
        finishWithError('O pareamento foi negado no DSH Web.')
        return
      }
      if (result.status === 'cancelled') {
        finishWithError('O pareamento foi cancelado.')
        return
      }
      finishWithError('O código expirou. Gere um novo.')
    } catch (error) {
      if (state.stopped || pairRef.current !== state) return
      if (error instanceof PairingError && (error.kind === 'network' || (error.status !== undefined && (error.status === 429 || error.status >= 500)))) {
        setMessage('Sem conexão; tentando novamente…')
        state.pollInterval = Math.min(10_000, state.pollInterval * 2)
        schedulePoll(state)
        return
      }
      finishWithError('Não foi possível consultar o pareamento. Gere um novo código.')
    }
  }

  function startCountdown(state: PairingState) {
    const tick = () => {
      if (state.stopped || pairRef.current !== state) return
      const remaining = Math.max(0, state.deadline - Date.now())
      const seconds = Math.ceil(remaining / 1000)
      setCountdown(`Expira em ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`)
      if (remaining <= 0) finishWithError('O código expirou. Gere um novo.')
    }
    tick()
    state.countdownTimer = setInterval(tick, 1000)
  }

  async function begin() {
    stopPairing()
    const credential = newCredential()
    const state: PairingState = {
      credential,
      stopped: false,
      pollTimer: null,
      countdownTimer: null,
      deadline: 0,
      pollInterval: 2000,
    }
    pairRef.current = state
    setStage('requesting')
    setCode('')
    setCountdown('')
    setMessage('Solicitando pareamento…')
    try {
      const ticket = await requestPairing(credential)
      if (state.stopped || pairRef.current !== state) return
      state.deadline = Date.now() + ticket.expiresInMs
      state.pollInterval = ticket.pollIntervalMs
      setCode(`${ticket.code.slice(0, 4)} ${ticket.code.slice(4)}`)
      setStage('waiting')
      setMessage('Aguardando aprovação no DSH Web do PC em Settings → Remote connection → Pairing requests.')
      startCountdown(state)
      schedulePoll(state)
    } catch (error) {
      if (state.stopped || pairRef.current !== state) return
      if (error instanceof PairingError && error.kind === 'network') {
        finishWithError('Não foi possível falar com o DSH. Verifique o Tailscale e o host Web.')
      } else {
        finishWithError('Não foi possível iniciar o pareamento. Verifique o Tailscale e o DSH Web.')
      }
    }
  }

  async function cancel() {
    const current = pairRef.current
    if (current === null) return
    const credential = current.credential
    stopPairing()
    setStage('idle')
    setCode('')
    setCountdown('')
    setMessage('Pareamento cancelado.')
    await cancelPairing(credential)
  }

  useEffect(() => {
    const onVisibility = () => {
      const current = pairRef.current
      if (document.visibilityState === 'visible' && current !== null && !current.stopped && current.deadline > 0) {
        if (current.pollTimer !== null) clearTimeout(current.pollTimer)
        current.pollTimer = null
        void poll(current)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stopPairing()
    }
  }, [])

  return (
    <div className="pairing-screen">
      <div className="pairing-inner">
        <div className="pairing-brand">
          <img className="pairing-icon" src="/session-flows-app/icons/icon-192.png" width="44" height="44" alt="" />
          <div>
            <h1>Session flows</h1>
            <p className="muted">Seu projeto, no celular.</p>
          </div>
        </div>

        <section className="pairing-card" aria-labelledby="pairing-title">
          <h2 id="pairing-title" className="pairing-heading">Conectar ao DSH</h2>
          <p className="pairing-copy">
            Este app instalado tem uma sessão própria. Pareie-o com o DSH Web do computador para acessar seus fluxos.
          </p>

          {stage === 'waiting' ? (
            <div className="pairing-panel">
              <div className="pairing-code-label">Código de pareamento</div>
              <code className="pairing-code">{code}</code>
              <p className="pairing-status" role="status" aria-live="polite">{message}</p>
              <p className="pairing-countdown" role="timer">{countdown}</p>
              <button type="button" className="button-secondary" onClick={() => { void cancel() }}>Cancelar</button>
            </div>
          ) : (
            <button
              type="button"
              className="button-primary pairing-action"
              disabled={stage === 'requesting'}
              onClick={() => { void begin() }}
            >
              {stage === 'requesting' ? 'Solicitando…' : 'Parear este dispositivo'}
            </button>
          )}

          {stage !== 'waiting' && message !== '' ? (
            <p className="pairing-message" role="status" aria-live="polite">{message}</p>
          ) : null}
        </section>

        <p className="pairing-hint">
          No PC, abra <strong>Configurações → Remote connection → Pairing requests</strong> e aprove o pedido deste celular.
        </p>
        <a className="pairing-link" href="/">Abrir o DSH Web ↗</a>
      </div>
    </div>
  )
}
