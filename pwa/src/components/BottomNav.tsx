import { ApprovalsIcon, ChatIcon, CompassIcon, GroupIcon } from '../icons'
import type { Tab } from '../types'

interface BottomNavProps {
  tab: Tab
  approvalCount: number
  onChange: (tab: Tab) => void
}

export function BottomNav({ tab, approvalCount, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      <button
        type="button"
        className={`nav-item${tab === 'conversations' ? ' is-active' : ''}`}
        aria-current={tab === 'conversations' ? 'page' : undefined}
        onClick={() => onChange('conversations')}
      >
        <ChatIcon />
        <span>Conversas</span>
      </button>
      <button
        type="button"
        className={`nav-item${tab === 'group' ? ' is-active' : ''}`}
        aria-current={tab === 'group' ? 'page' : undefined}
        onClick={() => onChange('group')}
      >
        <GroupIcon />
        <span>Grupo</span>
      </button>
      <button
        type="button"
        className={`nav-item${tab === 'explore' ? ' is-active' : ''}`}
        aria-current={tab === 'explore' ? 'page' : undefined}
        onClick={() => onChange('explore')}
      >
        <CompassIcon />
        <span>Explorar</span>
      </button>
      <button
        type="button"
        className={`nav-item${tab === 'approvals' ? ' is-active' : ''}`}
        aria-current={tab === 'approvals' ? 'page' : undefined}
        onClick={() => onChange('approvals')}
      >
        <ApprovalsIcon />
        <span>
          Aprovações
          {approvalCount > 0 ? <span className="nav-badge">{approvalCount}</span> : null}
        </span>
      </button>
    </nav>
  )
}
