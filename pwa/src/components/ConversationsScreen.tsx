import type { ActivityEvent, Agent, AgentState, Flow } from '../types'
import { agentPreview, formatTime, initials } from '../format'
import { TabHeader } from './TabHeader'

interface ConversationsScreenProps {
  flow: Flow | null
  flowMuted?: boolean
  states: Map<string, AgentState>
  unreadByAgent: Map<string, number>
  latestByAgent: Map<string, ActivityEvent>
  onOpenAgent: (agentName: string) => void
  onMenu: () => void
  onFlow: () => void
  onNewContact: () => void
}

export function ConversationsScreen({
  flow,
  flowMuted = false,
  states,
  unreadByAgent,
  latestByAgent,
  onOpenAgent,
  onMenu,
  onFlow,
  onNewContact,
}: ConversationsScreenProps) {
  const agents = flow?.agents ?? []
  return (
    <>
      <TabHeader title="Conversas" flowName={flow?.name ?? 'Sem fluxo'} flowMuted={flowMuted} onMenu={onMenu} onFlow={onFlow} />
      <main className="conversation-list">
        {agents.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum contato neste fluxo.</p>
          </div>
        ) : agents.map((agent) => (
          <ConversationRow
            key={agent.name}
            agent={agent}
            state={states.get(agent.name)}
            unread={unreadByAgent.get(agent.name) ?? 0}
            latest={latestByAgent.get(agent.name)}
            onOpen={() => onOpenAgent(agent.name)}
          />
        ))}
      </main>
      <button type="button" className="contact-fab" onClick={onNewContact}>+ Contato</button>
    </>
  )
}

interface ConversationRowProps {
  agent: Agent
  state: AgentState | undefined
  unread: number
  latest: ActivityEvent | undefined
  onOpen: () => void
}

function ConversationRow({ agent, state, unread, latest, onOpen }: ConversationRowProps) {
  const tone = state?.tone ?? 'muted'
  const preview = agentPreview(agent, latest)
  const time = latest === undefined ? '' : formatTime(latest.createdAt)
  return (
    <button type="button" className="conversation-row" onClick={onOpen}>
      <span className={`avatar-ring tone-${tone}`}>{initials(agent.name)}</span>
      <span className="conversation-row-main">
        <b>{agent.name}</b>
        <span className="conversation-preview">{preview}</span>
      </span>
      <span className="conversation-meta">
        {time !== '' ? <span className="conversation-time">{time}</span> : null}
        {unread > 0 ? <span className="unread-badge">{unread}</span> : null}
      </span>
    </button>
  )
}
