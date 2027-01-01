import type { Flow, NotificationsPayload } from '../types'
import { flowApprovalCount, flowInitial } from '../format'

interface FlowDrawerProps {
  flows: Flow[]
  selectedFlowId: string | null
  notifications: NotificationsPayload
  onSelect: (flowId: string) => void
  onClose: () => void
  onNewFlow: () => void
  onManage: () => void
  onSettings: () => void
}

export function FlowDrawer({
  flows,
  selectedFlowId,
  notifications,
  onSelect,
  onClose,
  onNewFlow,
  onManage,
  onSettings,
}: FlowDrawerProps) {
  return (
    <div className="drawer-layer">
      <button type="button" className="drawer-backdrop" aria-label="Fechar menu de fluxos" onClick={onClose} />
      <aside className="flow-drawer" role="dialog" aria-modal="true" aria-label="Fluxos">
        <div className="drawer-head">
          <h2>Fluxos</h2>
          <button type="button" className="drawer-manage" onClick={onManage}>Gerenciar</button>
        </div>
        <div className="drawer-flows">
          {flows.map((flow) => {
            const approvals = flowApprovalCount(notifications, flow.id)
            const contacts = flow.agents.length
            return (
              <button
                key={flow.id}
                type="button"
                className={`drawer-flow${flow.id === selectedFlowId ? ' is-selected' : ''}`}
                onClick={() => onSelect(flow.id)}
              >
                <span className="flow-avatar">{flowInitial(flow.name)}</span>
                <span className="drawer-flow-text">
                  <b>{flow.name}</b>
                  <span className="flow-counts">
                    {contacts === 1 ? '1 contato' : `${contacts} contatos`}
                    {approvals > 0 ? ` · ${approvals === 1 ? '1 aprovação' : `${approvals} aprovações`}` : ''}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        <button type="button" className="button-primary drawer-new-flow" onClick={onNewFlow}>+ Novo fluxo</button>
        <div className="drawer-spacer" />
        <button type="button" className="drawer-link" onClick={onSettings}>Configurações</button>
        <a className="drawer-link" href="/">Abrir no DSH ↗</a>
      </aside>
    </div>
  )
}
