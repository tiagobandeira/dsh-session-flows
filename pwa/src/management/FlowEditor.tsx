import type { Flow } from '../types'
import type { CatalogLookup, DraftValidation, FlowDraft } from './types'
import { contactIssues } from './draft'

interface FlowEditorProps {
  draft: FlowDraft
  editingFlowId: string | null
  flows: Flow[]
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  validation: DraftValidation
  showErrors: boolean
  dirty: boolean
  saving: boolean
  saveError: string | null
  notice: string | null
  onBack: () => void
  onNameChange: (value: string) => void
  onOpenInstructions: () => void
  onOpenContact: (contactKey: string) => void
  onAddContact: () => void
  onReuse: () => void
  onOpenAi: () => void
  onDelete: () => void
  onSave: () => void
  onDiscard: () => void
  onCatalogRetry: () => void
  onMore: () => void
}

function instructionSummary(value: string): string {
  const first = value.trim().split(/\r?\n/u)[0]?.trim() ?? ''
  if (first === '') return 'Opcional · vazio'
  return `Opcional · “${first.length > 42 ? `${first.slice(0, 42)}…` : first}”`
}

function contactUnavailableCount(contact: FlowDraft['contacts'][number], catalog: CatalogLookup | null): number {
  if (catalog === null) return 0
  let count = 0
  for (const session of contact.sessions) if (!catalog.sessionsById.has(session.session)) count += 1
  return count
}

export function FlowEditor({
  draft,
  editingFlowId,
  flows,
  catalog,
  catalogLoading,
  catalogError,
  validation,
  showErrors,
  dirty,
  saving,
  saveError,
  notice,
  onBack,
  onNameChange,
  onOpenInstructions,
  onOpenContact,
  onAddContact,
  onReuse,
  onOpenAi,
  onDelete,
  onSave,
  onDiscard,
  onCatalogRetry,
  onMore,
}: FlowEditorProps) {
  const nameIssue = showErrors
    ? validation.issues.find(issue => issue.message === 'Dê um nome ao fluxo')
    : undefined
  const generalIssues = showErrors
    ? validation.issues.filter(issue => (
      issue.contactKey === undefined
      && issue.message !== 'Dê um nome ao fluxo'
    ))
    : []
  const normalizedName = draft.name.trim().toLocaleLowerCase()
  const duplicateName = normalizedName !== '' && flows.some(flow => (
    flow.id !== editingFlowId && flow.name.trim().toLocaleLowerCase() === normalizedName
  ))

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>{editingFlowId === null ? 'Novo fluxo' : 'Editar fluxo'}</h1>
          <span>{editingFlowId === null ? 'Só existe depois de salvar' : (draft.name.trim() || 'Fluxo sem nome')}</span>
        </div>
        {editingFlowId === null ? null : (
          <button type="button" className="mgmt-header-action mgmt-header-more" aria-label="Mais ações" onClick={onMore}>⋯</button>
        )}
      </header>

      <main className="mgmt-main">
        {showErrors && validation.errorCount > 0 ? (
          <div className="mgmt-summary-error" role="alert">
            <b>{validation.errorCount} {validation.errorCount === 1 ? 'ponto' : 'pontos'} para corrigir.</b>{' '}
            Nada foi perdido.
          </div>
        ) : null}
        {notice !== null ? <div className="mgmt-notice mgmt-notice-success" role="status">{notice}</div> : null}
        {catalogLoading ? <p className="mgmt-hint">Carregando workspaces e sessões…</p> : null}
        {catalogError ? (
          <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
            <b>Catálogo indisponível</b>
            <span>Não carregou workspaces e sessões</span>
            <button type="button" className="mgmt-link" onClick={onCatalogRetry}>Tentar de novo</button>
          </div>
        ) : null}

        <label className="mgmt-field">
          <span className="mgmt-label">Nome do fluxo (obrigatório)</span>
          <input
            className={`mgmt-input${nameIssue !== undefined ? ' mgmt-input-error' : ''}`}
            value={draft.name}
            onChange={(event) => onNameChange(event.target.value)}
            aria-invalid={nameIssue !== undefined}
          />
        </label>
        {nameIssue !== undefined ? <span className="mgmt-error-text">{nameIssue.message}</span> : null}
        {duplicateName ? <span className="mgmt-hint">Já existe outro fluxo com este nome</span> : null}

        <button type="button" className="mgmt-instructions-card" onClick={onOpenInstructions}>
          <span>
            <b>Instruções do fluxo</b>
            <span>{instructionSummary(draft.instructions)}</span>
          </span>
          <span className="mgmt-chevron" aria-hidden="true">›</span>
        </button>

        <div className="mgmt-contacts-head">
          <b>Contatos · {draft.contacts.length}</b>
          <button type="button" className="mgmt-link" onClick={onReuse}>Reutilizar</button>
          <button type="button" className="mgmt-link" onClick={onAddContact}>+ Contato</button>
        </div>

        {draft.contacts.length === 0 ? <p className="mgmt-empty-line">Nenhum contato ainda.</p> : null}
        {draft.contacts.map((contact) => {
          const issues = showErrors ? contactIssues(validation.issues, contact.key) : []
          const unavailable = contactUnavailableCount(contact, catalog)
          const sessionCount = contact.sessions.length
          return (
            <button type="button" className="mgmt-contact-row" key={contact.key} onClick={() => onOpenContact(contact.key)}>
              <span className="mgmt-contact-main">
                <b>{contact.name.trim() === '' ? 'Contato sem nome' : contact.name}</b>
                <span className={`mgmt-contact-sub${unavailable > 0 ? ' mgmt-warning' : ''}`}>
                  {contact.role.trim() !== '' ? `${contact.role.trim()} · ` : ''}
                  {sessionCount === 1 ? '1 sessão' : `${sessionCount} sessões`}
                  {unavailable > 0 ? ` · ${unavailable} sessão indisponível` : ''}
                </span>
                {issues.map(issue => (
                  <span className="mgmt-error-text" key={issue.key}>{issue.message}</span>
                ))}
              </span>
              <span className="mgmt-chevron" aria-hidden="true">›</span>
            </button>
          )
        })}

        {generalIssues.length > 0 ? (
          <>
            <span className="mgmt-section-label">OUTROS AVISOS</span>
            {generalIssues.map(issue => (
              <span className="mgmt-general-error" key={issue.key}>{issue.message}</span>
            ))}
          </>
        ) : null}

        <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={onOpenAi}>✦ Preencher com IA</button>
        {editingFlowId === null ? null : (
          <button type="button" className="mgmt-danger-link" onClick={onDelete}>Excluir fluxo</button>
        )}
      </main>

      <footer className="mgmt-footer">
        {saveError !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{saveError}</div> : null}
        {dirty ? <div className="mgmt-unsaved">● Alterações não salvas</div> : null}
        <div className="mgmt-footer-row">
          {dirty ? (
            <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onDiscard} disabled={saving}>
              Descartar
            </button>
          ) : null}
          <button
            type="button"
            className="mgmt-btn mgmt-btn-primary mgmt-btn-grow"
            onClick={onSave}
            disabled={saving}
            aria-busy={saving}
          >
            {saving ? 'Salvando…' : 'Salvar fluxo'}
          </button>
        </div>
      </footer>
    </div>
  )
}
