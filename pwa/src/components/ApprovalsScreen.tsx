import type { ActionRequest, Flow, NativeApprovalGroup, NotificationsPayload } from '../types'
import { actionTitle, actionsForFlow } from '../format'
import { TabHeader } from './TabHeader'

interface ApprovalsScreenProps {
  flow: Flow | null
  flowMuted?: boolean
  notifications: NotificationsPayload
  nativeGroups: NativeApprovalGroup[]
  decidingId: string | null
  decisionError: string
  onDecide: (actionId: string, decision: 'allow' | 'deny') => void
  onMenu: () => void
  onFlow: () => void
}

export function ApprovalsScreen({
  flow,
  flowMuted = false,
  notifications,
  nativeGroups,
  decidingId,
  decisionError,
  onDecide,
  onMenu,
  onFlow,
}: ApprovalsScreenProps) {
  const actions = actionsForFlow(notifications.actions, flow?.id ?? null)
  return (
    <>
      <TabHeader title="Aprovações" flowName={flow?.name ?? 'Sem fluxo'} flowMuted={flowMuted} onMenu={onMenu} onFlow={onFlow} />
      <main className="approvals">
        {decisionError !== '' ? <p className="approval-error" role="alert">{decisionError}</p> : null}
        {actions.map((action) => (
          <PluginActionCard
            key={action.id}
            action={action}
            deciding={decidingId === action.id}
            onDecide={onDecide}
          />
        ))}
        {actions.length === 0 ? (
          <p className="empty-note">Nenhuma ação de plugin aguardando aprovação.</p>
        ) : null}

        {nativeGroups.length > 0 ? (
          nativeGroups.map((group) => (
            <NativeApprovalCard key={group.agent.name} group={group} />
          ))
        ) : (
          <article className="approval-card">
            <span className="approval-label">DSH · permissão de ferramenta</span>
            <b className="approval-title">Aprovações nativas são feitas no próprio DSH</b>
            <span className="approval-text">Quando um contato precisar de permissão de ferramenta, a aprovação é feita no DSH Web.</span>
            <div className="approval-actions">
              <a className="button-outline full-button" href="/">Abrir no DSH ↗</a>
            </div>
          </article>
        )}
      </main>
    </>
  )
}

function PluginActionCard({
  action,
  deciding,
  onDecide,
}: {
  action: ActionRequest
  deciding: boolean
  onDecide: (actionId: string, decision: 'allow' | 'deny') => void
}) {
  return (
    <article className="approval-card">
      <span className="approval-label">PLUGIN · envio entre agentes</span>
      <b className="approval-title">{actionTitle(action)}</b>
      <span className="approval-quote">“{action.text}”</span>
      <div className="approval-actions">
        <button
          type="button"
          className="button-primary"
          disabled={deciding}
          onClick={() => onDecide(action.id, 'allow')}
        >
          {deciding ? 'Aprovando…' : 'Aprovar'}
        </button>
        <button
          type="button"
          className="button-outline"
          disabled={deciding}
          onClick={() => onDecide(action.id, 'deny')}
        >
          Recusar
        </button>
      </div>
    </article>
  )
}

function NativeApprovalCard({ group }: { group: NativeApprovalGroup }) {
  return (
    <article className="approval-card">
      <span className="approval-label">DSH · permissão de ferramenta</span>
      <b className="approval-title">{group.agent.name} precisa de você</b>
      <span className="approval-text">
        {group.sessions.length === 1
          ? group.sessions[0].label
          : `${group.sessions.length} sessões aguardando permissão.`}
      </span>
      <span className="approval-text">Essa aprovação é feita no próprio DSH.</span>
      <div className="approval-actions">
        <a className="button-outline full-button" href="/">Abrir no DSH ↗</a>
      </div>
    </article>
  )
}
