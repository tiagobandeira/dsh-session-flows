import { useEffect, useRef, useState } from 'react'
import type { ActivityEvent, Agent, AgentState, Flow } from '../types'
import {
  activityHeader,
  activityTime,
  dateKey,
  dateLabel,
  initials,
} from '../format'
import { TabHeader } from './TabHeader'

interface GroupScreenProps {
  flow: Flow | null
  flowMuted?: boolean
  states: Map<string, AgentState>
  events: ActivityEvent[]
  loading: boolean
  error: Error | null
  onOpenAgent: (agentName: string) => void
  onMenu: () => void
  onFlow: () => void
  onRetry: () => void
}

function statusRank(state: AgentState | undefined): number {
  if (state === undefined) return 4
  if (state.key === 'approval' || state.key === 'permission') return 0
  if (state.key === 'working' || state.key === 'answering' || state.key === 'waiting') return 1
  if (state.key === 'free') return 2
  return 3
}

export function GroupScreen({
  flow,
  flowMuted = false,
  states,
  events,
  loading,
  error,
  onOpenAgent,
  onMenu,
  onFlow,
  onRetry,
}: GroupScreenProps) {
  const agents = [...(flow?.agents ?? [])].sort((left, right) => statusRank(states.get(left.name)) - statusRank(states.get(right.name)))
  const feedRef = useRef<HTMLElement | null>(null)
  const nearBottomRef = useRef(true)
  const previousCountRef = useRef(0)
  const [newActivity, setNewActivity] = useState(false)

  useEffect(() => {
    const element = feedRef.current
    if (element === null) return
    const previousCount = previousCountRef.current
    previousCountRef.current = events.length
    if (previousCount === 0 || nearBottomRef.current) {
      element.scrollTop = element.scrollHeight
      setNewActivity(false)
    } else if (events.length > previousCount) {
      setNewActivity(true)
    }
  }, [events])

  function onScroll() {
    const element = feedRef.current
    if (element === null) return
    const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 80
    nearBottomRef.current = atBottom
    if (atBottom) setNewActivity(false)
  }

  function jumpToLatest() {
    const element = feedRef.current
    if (element !== null) element.scrollTop = element.scrollHeight
    nearBottomRef.current = true
    setNewActivity(false)
  }

  const sortedEvents = [...events].sort((left, right) => left.createdAt - right.createdAt)
  let lastDate = ''

  return (
    <>
      <TabHeader title="Grupo" flowName={flow?.name ?? 'Sem fluxo'} flowMuted={flowMuted} onMenu={onMenu} onFlow={onFlow} />
      <div className="group-contacts" aria-label="Contatos do fluxo">
        {agents.map((agent) => (
          <GroupContact
            key={agent.name}
            agent={agent}
            state={states.get(agent.name)}
            onOpen={() => onOpenAgent(agent.name)}
          />
        ))}
      </div>

      <main className="group-feed" ref={feedRef} onScroll={onScroll}>
        {loading && events.length === 0 ? (
          <p className="inline-state" role="status">Carregando atividade…</p>
        ) : error !== null && events.length === 0 ? (
          <div className="inline-state inline-error" role="alert">
            <p>Não foi possível carregar a atividade.</p>
            <button type="button" className="button-secondary small-button" onClick={onRetry}>Tentar novamente</button>
          </div>
        ) : sortedEvents.length === 0 ? (
          <p className="inline-state">Nenhuma atividade neste fluxo ainda.</p>
        ) : (
          sortedEvents.map((event) => {
            const key = dateKey(event.createdAt)
            const showDate = key !== lastDate
            lastDate = key
            return (
              <div className="feed-entry" key={event.id}>
                {showDate ? <div className="feed-date">{dateLabel(event.createdAt)}</div> : null}
                <article className="feed-card">
                  <div className="feed-card-head">{activityHeader(event, states)}</div>
                  <div className="feed-card-text">{event.text}</div>
                  <div className="feed-card-time">{activityTime(event)}</div>
                </article>
              </div>
            )
          })
        )}
      </main>
      {newActivity ? (
        <button type="button" className="new-activity" onClick={jumpToLatest}>
          Novas atividades ↓
        </button>
      ) : null}
    </>
  )
}

function GroupContact({ agent, state, onOpen }: { agent: Agent; state: AgentState | undefined; onOpen: () => void }) {
  const tone = state?.tone ?? 'muted'
  return (
    <button type="button" className="group-contact" onClick={onOpen} aria-label={`Abrir conversa com ${agent.name}`}>
      <span className={`group-ring tone-${tone}`}>{initials(agent.name)}</span>
      <span className={`group-status tone-${tone}`}>{state?.short ?? '—'}</span>
    </button>
  )
}
