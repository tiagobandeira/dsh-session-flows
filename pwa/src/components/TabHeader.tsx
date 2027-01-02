import { BellOffIcon, ChevronDownIcon, MenuIcon } from '../icons'

interface TabHeaderProps {
  title: string
  flowName: string
  flowMuted?: boolean
  onMenu: () => void
  onFlow: () => void
}

export function TabHeader({ title, flowName, flowMuted = false, onMenu, onFlow }: TabHeaderProps) {
  return (
    <header className="tab-header">
      <button type="button" className="icon-button" aria-label="Fluxos" onClick={onMenu}>
        <MenuIcon />
      </button>
      <div className="tab-heading">
        <h1>{title}</h1>
        <button
          type="button"
          className={`flow-picker${flowMuted ? ' is-muted' : ''}`}
          aria-label={flowMuted ? 'Selecionar fluxo. Notificações silenciadas.' : 'Selecionar fluxo'}
          onClick={onFlow}
        >
          <span className="flow-name">{flowName}</span>
          {flowMuted ? (
            <span className="flow-muted"><BellOffIcon size={14} /> silenciado</span>
          ) : null}
          <ChevronDownIcon />
        </button>
      </div>
    </header>
  )
}
