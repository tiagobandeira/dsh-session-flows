import { ChevronDownIcon, MenuIcon } from '../icons'

interface TabHeaderProps {
  title: string
  flowName: string
  onMenu: () => void
  onFlow: () => void
}

export function TabHeader({ title, flowName, onMenu, onFlow }: TabHeaderProps) {
  return (
    <header className="tab-header">
      <button type="button" className="icon-button" aria-label="Fluxos" onClick={onMenu}>
        <MenuIcon />
      </button>
      <div className="tab-heading">
        <h1>{title}</h1>
        <button type="button" className="flow-picker" aria-label="Selecionar fluxo" onClick={onFlow}>
          <span>{flowName}</span>
          <ChevronDownIcon />
        </button>
      </div>
    </header>
  )
}
