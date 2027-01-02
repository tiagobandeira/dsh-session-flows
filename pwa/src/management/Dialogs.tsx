import { useEffect, useState, type ReactNode } from 'react'
import type { Flow } from '../types'
import type { ContactDraft } from './types'

interface SheetFrameProps {
  title: string
  onClose: () => void
  children: ReactNode
}

function SheetFrame({ title, onClose, children }: SheetFrameProps) {
  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Fechar" onClick={onClose} />
      <section className="sheet-panel mgmt-sheet-panel" role="dialog" aria-modal="true" aria-label={title}>
        {children}
      </section>
    </div>
  )
}

interface DeleteFlowSheetProps {
  flow: Flow
  selected: boolean
  busy: boolean
  error: string | null
  onClose: () => void
  onConfirm: () => void
}

export function DeleteFlowSheet({ flow, selected, busy, error, onClose, onConfirm }: DeleteFlowSheetProps) {
  const [understood, setUnderstood] = useState(false)

  useEffect(() => {
    setUnderstood(false)
  }, [flow.id])

  return (
    <SheetFrame title="Excluir fluxo" onClose={onClose}>
      <h2 className="mgmt-sheet-title">Excluir “{flow.name}”?</h2>
      <span className="mgmt-hint">{flow.file} · {flow.agents.length === 1 ? '1 contato' : `${flow.agents.length} contatos`}</span>
      <div className="mgmt-consequence mgmt-consequence-delete">
        <span>SERÁ APAGADO</span>
        <b>O fluxo e suas instruções</b>
      </div>
      <div className="mgmt-consequence mgmt-consequence-keep">
        <span>CONTINUA EXISTINDO</span>
        <b>Sessões DSH, conversas, mensagens e outros fluxos</b>
      </div>
      <div className="mgmt-info-box mgmt-danger-box">
        Não há lixeira nem desfazer.
        {selected ? ' Como é o fluxo selecionado, a PWA abrirá outro ou ficará vazia.' : ''}
      </div>
      {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
      <label className="mgmt-understood">
        <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
        <span>
          <b>Entendi que não dá para desfazer</b>
          <span>Marque para liberar o botão</span>
        </span>
      </label>
      <div className="mgmt-two-actions">
        <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button
          type="button"
          className="mgmt-btn mgmt-btn-danger mgmt-btn-grow"
          disabled={!understood || busy}
          onClick={onConfirm}
        >
          {busy ? 'Excluindo…' : 'Excluir fluxo'}
        </button>
      </div>
    </SheetFrame>
  )
}

interface MoreFlowSheetProps {
  flow: Flow
  onOpen: () => void
  onEdit: () => void
  onInstructions: () => void
  onDelete: () => void
  onClose: () => void
}

export function MoreFlowSheet({ flow, onOpen, onEdit, onInstructions, onDelete, onClose }: MoreFlowSheetProps) {
  return (
    <SheetFrame title="Ações do fluxo" onClose={onClose}>
      <div className="mgmt-sheet-head">
        <h2 className="mgmt-sheet-title">{flow.name}</h2>
        <span className="mgmt-hint">{flow.file}</span>
      </div>
      <div className="mgmt-sheet-actions">
        <button type="button" className="mgmt-sheet-action" onClick={onOpen}>Abrir</button>
        <button type="button" className="mgmt-sheet-action" onClick={onEdit}>Editar</button>
        <button type="button" className="mgmt-sheet-action" onClick={onInstructions}>Instruções do fluxo</button>
        <button type="button" className="mgmt-sheet-action mgmt-danger-text" onClick={onDelete}>Excluir fluxo</button>
        <a className="mgmt-sheet-action mgmt-accent" href="/">Abrir no DSH ↗</a>
      </div>
    </SheetFrame>
  )
}

interface FlowEditorMoreSheetProps {
  name: string
  canDelete: boolean
  saving: boolean
  error: string | null
  onSaveModel: () => void
  onDelete: () => void
  onClose: () => void
}

export function FlowEditorMoreSheet({
  name,
  canDelete,
  saving,
  error,
  onSaveModel,
  onDelete,
  onClose,
}: FlowEditorMoreSheetProps) {
  return (
    <SheetFrame title="Ações do fluxo" onClose={onClose}>
      <div className="mgmt-sheet-head">
        <h2 className="mgmt-sheet-title">{name}</h2>
        <span className="mgmt-hint">O modelo é salvo sem as sessões.</span>
      </div>
      <div className="mgmt-sheet-actions">
        <button type="button" className="mgmt-sheet-action" onClick={onSaveModel} disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar como modelo'}
        </button>
        {canDelete ? (
          <button type="button" className="mgmt-sheet-action mgmt-danger-text" onClick={onDelete} disabled={saving}>
            Excluir fluxo
          </button>
        ) : null}
      </div>
      {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
      <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={onClose} disabled={saving}>
        Fechar
      </button>
    </SheetFrame>
  )
}

interface ReuseContactSheetProps {
  candidates: Array<{ key: string; flowName: string; contact: ContactDraft }>
  onPick: (candidate: { key: string; flowName: string; contact: ContactDraft }) => void
  onClose: () => void
}

export function ReuseContactSheet({ candidates, onPick, onClose }: ReuseContactSheetProps) {
  return (
    <SheetFrame title="Reutilizar contato" onClose={onClose}>
      <h2 className="mgmt-sheet-title">Reutilizar contato</h2>
      <span className="mgmt-hint">Contatos de outros fluxos que ainda não usam as sessões deste fluxo.</span>
      {candidates.length === 0 ? (
        <div className="mgmt-state-card mgmt-state-card-compact">
          <b>Nenhum contato disponível</b>
          <span>As sessões deles já estão em uso neste fluxo.</span>
        </div>
      ) : (
        <div className="mgmt-sheet-actions">
          {candidates.map(candidate => (
            <button type="button" className="mgmt-sheet-action" key={candidate.key} onClick={() => onPick(candidate)}>
              <b>{candidate.contact.name || 'Contato sem nome'}</b>
              <span className="mgmt-sheet-action-sub">
                {candidate.flowName}
                {candidate.contact.role.trim() !== '' ? ` · ${candidate.contact.role.trim()}` : ''}
                {candidate.contact.sessions.length === 1 ? ' · 1 sessão' : ` · ${candidate.contact.sessions.length} sessões`}
              </span>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={onClose}>Fechar</button>
    </SheetFrame>
  )
}

interface DiscardSheetProps {
  onContinue: () => void
  onDiscard: () => void
}

export function DiscardSheet({ onContinue, onDiscard }: DiscardSheetProps) {
  return (
    <SheetFrame title="Descartar alterações" onClose={onContinue}>
      <h2 className="mgmt-sheet-title">Descartar alterações?</h2>
      <span className="mgmt-hint">O que não foi salvo se perde.</span>
      <div className="mgmt-two-actions">
        <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onContinue}>Continuar editando</button>
        <button type="button" className="mgmt-btn mgmt-btn-danger mgmt-btn-grow" onClick={onDiscard}>Descartar</button>
      </div>
    </SheetFrame>
  )
}

interface ManagementGateProps {
  title: string
  body: string
  actionLabel: string
  onAction: () => void
  onClose?: () => void
  onBackLabel?: string
}

export function ManagementGate({ title, body, actionLabel, onAction, onClose, onBackLabel }: ManagementGateProps) {
  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        {onClose === undefined ? <span className="mgmt-back-space" /> : (
          <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onClose}>‹</button>
        )}
        <div className="mgmt-heading">
          <h1>Fluxos</h1>
          <span>Gerenciamento</span>
        </div>
      </header>
      <main className="mgmt-main">
        <div className="mgmt-state-card mgmt-state-card-gate">
          <b>{title}</b>
          <span>{body}</span>
          <button type="button" className="mgmt-link" onClick={onAction}>{actionLabel}</button>
        </div>
        {onClose !== undefined && onBackLabel !== undefined ? (
          <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={onClose}>{onBackLabel}</button>
        ) : null}
      </main>
    </div>
  )
}
