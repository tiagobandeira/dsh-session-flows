import { useState } from 'react'

import type { Flow, NotificationsPayload } from '../types'
import { flowApprovalCount, flowInitial } from '../format'
import { BellIcon, BellOffIcon } from '../icons'

interface FlowDrawerProps {
  flows: Flow[]
  selectedFlowId: string | null
  notifications: NotificationsPayload
  notificationsActive: boolean
  mutedFlowIds: string[]
  pushError: string | null
  onSelect: (flowId: string) => void
  onClose: () => void
  onNewFlow: () => void
  onManage: () => void
  onSettings: () => void
  onToggleFlowNotifications: (flowId: string, muted: boolean) => Promise<void>
  onOpenNotifications: () => void
}

export function FlowDrawer({
  flows,
  selectedFlowId,
  notifications,
  notificationsActive,
  mutedFlowIds,
  pushError,
  onSelect,
  onClose,
  onNewFlow,
  onManage,
  onSettings,
  onToggleFlowNotifications,
  onOpenNotifications,
}: FlowDrawerProps) {
  const [menuFlowId, setMenuFlowId] = useState<string | null>(null)
  const [busyFlowId, setBusyFlowId] = useState<string | null>(null)
  const muted = new Set(mutedFlowIds)

  async function toggleFlow(flowId: string, currentlyMuted: boolean) {
    if (busyFlowId !== null) return
    setBusyFlowId(flowId)
    try {
      await onToggleFlowNotifications(flowId, !currentlyMuted)
    } finally {
      setBusyFlowId(null)
    }
  }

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
            const isMuted = muted.has(flow.id)
            const menuOpen = menuFlowId === flow.id
            return (
              <div className="drawer-flow-group" key={flow.id}>
                <div className="drawer-flow-row">
                  <button
                    type="button"
                    className={`drawer-flow drawer-flow-main${flow.id === selectedFlowId ? ' is-selected' : ''}`}
                    onClick={() => onSelect(flow.id)}
                  >
                    <span className="flow-avatar">{flowInitial(flow.name)}</span>
                    <span className="drawer-flow-text">
                      <b>{flow.name}</b>
                      <span className="flow-counts">
                        {isMuted ? (
                          <>
                            <span className="flow-muted-inline">
                              <BellOffIcon size={14} />
                              Silenciado
                            </span>
                            {approvals > 0 ? ` · ${approvals === 1 ? '1 aprovação' : `${approvals} aprovações`}` : ''}
                          </>
                        ) : (
                          <>
                            {contacts === 1 ? '1 contato' : `${contacts} contatos`}
                            {approvals > 0 ? ` · ${approvals === 1 ? '1 aprovação' : `${approvals} aprovações`}` : ''}
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`drawer-flow-bell${isMuted ? ' is-muted' : ''}${menuOpen ? ' is-open' : ''}`}
                    aria-label={`Opções de notificações de ${flow.name}`}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuFlowId(menuOpen ? null : flow.id)}
                  >
                    {isMuted ? <BellOffIcon size={19} /> : <BellIcon size={19} />}
                  </button>
                </div>
                {menuOpen ? (
                  <section className="drawer-flow-menu" aria-label={`Notificações de ${flow.name}`}>
                    <b>{flow.name}</b>
                    {notificationsActive ? (
                      <>
                        <button
                          type="button"
                          className="drawer-menu-action"
                          disabled={busyFlowId !== null}
                          onClick={() => { void toggleFlow(flow.id, isMuted) }}
                        >
                          {isMuted ? <BellIcon size={17} /> : <BellOffIcon size={17} />}
                          {isMuted ? 'Ativar notificações deste fluxo' : 'Silenciar notificações deste fluxo'}
                        </button>
                        <p className="drawer-menu-note">Inclui permissões e autorizações deste fluxo.</p>
                      </>
                    ) : (
                      <p className="drawer-menu-note is-plain">As notificações estão desligadas neste aparelho.</p>
                    )}
                    {pushError === null ? null : (
                      <p className="drawer-flow-error" role="alert">{pushError}</p>
                    )}
                    <button
                      type="button"
                      className="drawer-menu-link"
                      onClick={onOpenNotifications}
                    >
                      {notificationsActive ? 'Configurar notificações…' : 'Abrir configurações de notificações'}
                    </button>
                  </section>
                ) : null}
              </div>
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
