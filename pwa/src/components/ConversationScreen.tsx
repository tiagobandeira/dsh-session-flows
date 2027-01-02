import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../api'
import {
  initials,
  isFlowMessage,
  messageBody,
  messageIsSelf,
  messageLabel,
  sessionStatus,
  sessionTone,
} from '../format'
import type {
  Agent,
  AgentState,
  ConversationPayload,
  ConversationMessage,
} from '../types'

interface ReplyBanner {
  sessionId: string
  label: string
}

interface ConversationScreenProps {
  agent: Agent
  activeSessionId: string
  states: Map<string, AgentState>
  unreadBySession: Map<string, number>
  conversation: ConversationPayload | null
  loading: boolean
  error: Error | null
  banner: ReplyBanner | null
  onBanner: () => void
  onSelectSession: (sessionId: string) => void
  onBack: () => void
  onSend: (text: string) => Promise<void>
  onCancelQueue: (itemId: string) => Promise<void>
  onRetry: () => void
}

function chatErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'session-not-found' || error.code === 'flow-session-not-found') return 'A sessão não está mais disponível.'
    if (error.code === 'message-too-long') return 'A mensagem é longa demais.'
    if (error.code === 'model-unavailable') return 'Nenhum modelo disponível para esta sessão.'
    if (error.code === 'agent-busy') return 'O contato está ocupado; a mensagem ficou na fila.'
    if (error.kind === 'network') return 'Sem conexão; não deu para confirmar o envio.'
    if (error.kind === 'auth') return 'A sessão do DSH expirou. Pareie novamente.'
  }
  return 'Não foi possível enviar a mensagem.'
}

export function ConversationScreen({
  agent,
  activeSessionId,
  states,
  unreadBySession,
  conversation,
  loading,
  error,
  banner,
  onBanner,
  onSelectSession,
  onBack,
  onSend,
  onCancelQueue,
  onRetry,
}: ConversationScreenProps) {
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [queueOpen, setQueueOpen] = useState(false)
  const [queueBusyId, setQueueBusyId] = useState<string | null>(null)
  const [queueError, setQueueError] = useState('')
  const listRef = useRef<HTMLElement | null>(null)
  const nearBottomRef = useRef(true)

  const activeSession = agent.sessions.find(session => session.session === activeSessionId) ?? agent.sessions[0]
  const agentState = states.get(agent.name)
  const contactTone = agentState?.tone ?? (activeSession ? sessionTone(sessionStatus(activeSession)) : 'muted')
  const contactLabel = agentState?.short ?? (activeSession ? (sessionStatus(activeSession) === 'free' ? 'livre' : sessionStatus(activeSession) === 'busy' ? 'trabalhando' : 'aguardando') : '')
  const messages = conversation?.messages ?? []
  const queue = conversation?.queue ?? []
  const sessionAvailable = activeSession?.available !== false

  useEffect(() => {
    const element = listRef.current
    if (element === null) return
    if (nearBottomRef.current) element.scrollTop = element.scrollHeight
  }, [activeSessionId, messages.length, conversation])

  function onScroll() {
    const element = listRef.current
    if (element === null) return
    nearBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (text === '' || sending || !sessionAvailable) return
    setSending(true)
    setSendError('')
    try {
      await onSend(text)
      setInput('')
    } catch (caught) {
      setSendError(chatErrorMessage(caught))
    } finally {
      setSending(false)
    }
  }

  async function cancelQueue(itemId: string) {
    if (queueBusyId !== null) return
    setQueueBusyId(itemId)
    setQueueError('')
    try {
      await onCancelQueue(itemId)
    } catch (caught) {
      setQueueError(caught instanceof ApiError && caught.code === 'not-managed'
        ? 'Essa mensagem não foi enviada pelo app.'
        : 'Não foi possível remover a mensagem da fila.')
    } finally {
      setQueueBusyId(null)
    }
  }

  return (
    <div className="conversation-screen">
      <header className="conversation-header">
        <button type="button" className="back-button" aria-label="Voltar" onClick={onBack}>‹</button>
        <span className="contact-avatar">{initials(agent.name)}</span>
        <h1>{agent.name}</h1>
        <span className={`contact-status tone-${contactTone}`}>● {contactLabel}</span>
      </header>

      <nav className="session-tabs" aria-label="Sessões">
        {agent.sessions.map((session) => {
          const status = sessionStatus(session)
          const unread = unreadBySession.get(session.session) ?? 0
          const active = session.session === activeSessionId
          return (
            <button
              key={session.session}
              type="button"
              className={`session-tab${active ? ' is-active' : ''}`}
              onClick={() => onSelectSession(session.session)}
            >
              <span className={`session-dot tone-${sessionTone(status)}`} aria-hidden="true" />
              {session.label}
              {unread > 0 ? <span className="session-unread">{unread}</span> : null}
            </button>
          )
        })}
      </nav>

      {banner !== null ? (
        <div className="reply-banner">
          <span>Resposta em <b>{banner.label}</b></span>
          <button type="button" className="reply-button" onClick={onBanner}>Ver</button>
        </div>
      ) : null}

      <main className="messages" ref={listRef} onScroll={onScroll}>
        {conversation === null && loading ? (
          <p className="inline-state" role="status">Carregando conversa…</p>
        ) : error !== null && conversation === null ? (
          <div className="inline-state inline-error" role="alert">
            <p>Não foi possível carregar a conversa.</p>
            <button type="button" className="button-secondary small-button" onClick={onRetry}>Tentar novamente</button>
          </div>
        ) : messages.length === 0 ? (
          <p className="inline-state">Nenhuma mensagem nesta sessão.</p>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} agentName={agent.name} />
          ))
        )}
      </main>

      <footer className="composer-area">
        {queue.length > 0 ? (
          <button
            type="button"
            className="queue-chip"
            aria-expanded={queueOpen}
            onClick={() => setQueueOpen(value => !value)}
          >
            Na fila ({queue.length})
          </button>
        ) : null}
        {queueOpen && queue.length > 0 ? (
          <div className="queue-panel">
            {queue.map((item) => (
              <div className="queue-item" key={item.id || item.text}>
                <span className="queue-text">{item.text.trim() !== '' ? item.text : 'Conteúdo não textual'}</span>
                {item.managed ? (
                  <button
                    type="button"
                    className="queue-cancel"
                    disabled={queueBusyId !== null}
                    onClick={() => { void cancelQueue(item.id) }}
                  >
                    {queueBusyId === item.id ? 'Cancelando…' : 'Cancelar'}
                  </button>
                ) : null}
              </div>
            ))}
            {queueError !== '' ? <p className="composer-error">{queueError}</p> : null}
          </div>
        ) : null}

        <form className="composer" onSubmit={(event) => { void submit(event) }}>
          <input
            aria-label="Mensagem"
            className="composer-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={sessionAvailable ? `Mensagem em ${activeSession?.label ?? agent.name}` : 'Sessão indisponível'}
            disabled={!sessionAvailable || sending}
          />
          <button
            type="submit"
            className="send-button"
            aria-label="Enviar"
            disabled={!sessionAvailable || sending || input.trim() === ''}
          >
            ↑
          </button>
        </form>
        {sendError !== '' ? <p className="composer-error" role="status">{sendError}</p> : null}
      </footer>
    </div>
  )
}

function MessageBubble({ message, agentName }: { message: ConversationMessage; agentName: string }) {
  const self = messageIsSelf(message)
  const flow = isFlowMessage(message)
  return (
    <div className={`message${self ? ' is-self' : ''}${flow ? ' is-flow' : ''}`}>
      <div className="message-meta">{messageLabel(message, agentName)}</div>
      <div className="message-text">{messageBody(message)}</div>
    </div>
  )
}
