import type { CatalogLookup, ContactDraft } from './types'
import { sessionDisplayTitle, workspaceDisplayTitle } from './draft'

interface ContactEditorProps {
  contact: ContactDraft
  flowName: string
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  notice: string | null
  onChange: (patch: Partial<ContactDraft>) => void
  onAliasChange: (sessionId: string, value: string) => void
  onRemoveSession: (sessionId: string) => void
  onAddExisting: () => void
  onCreateSession: () => void
  onRemoveContact: () => void
  onBack: () => void
  onDone: () => void
  onCatalogRetry: () => void
}

export function ContactEditor({
  contact,
  flowName,
  catalog,
  catalogLoading,
  catalogError,
  notice,
  onChange,
  onAliasChange,
  onRemoveSession,
  onAddExisting,
  onCreateSession,
  onRemoveContact,
  onBack,
  onDone,
  onCatalogRetry,
}: ContactEditorProps) {
  const catalogReady = catalog !== null && !catalogError
  const title = contact.name.trim() === '' ? 'Novo contato' : contact.name.trim()

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>{title}</h1>
          <span>Contato de {flowName}</span>
        </div>
      </header>

      <main className="mgmt-main">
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
          <span className="mgmt-label">Nome (obrigatório)</span>
          <input
            className="mgmt-input"
            value={contact.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>

        <label className="mgmt-field">
          <span className="mgmt-label">Papel (opcional)</span>
          <input
            className="mgmt-input"
            value={contact.role}
            onChange={(event) => onChange({ role: event.target.value })}
          />
          <span className="mgmt-hint">Visível para os outros participantes</span>
        </label>

        <label className="mgmt-field">
          <span className="mgmt-label">Persona / instruções (opcional)</span>
          <textarea
            className="mgmt-textarea"
            value={contact.instructions}
            rows={3}
            onChange={(event) => onChange({ instructions: event.target.value })}
          />
          <span className="mgmt-hint">Só este agente recebe</span>
        </label>

        <div className="mgmt-sessions-head">
          <b>Sessões · mínimo 1</b>
        </div>
        {contact.sessions.length === 0 ? (
          <p className="mgmt-error-text">Adicione pelo menos uma sessão.</p>
        ) : null}

        {contact.sessions.map((session) => {
          const choice = catalog?.sessionsById.get(session.session)
          const sessionTitle = sessionDisplayTitle(choice, session.session)
          const workspaceTitle = workspaceDisplayTitle(choice, session.workspace)
          const unavailable = catalogReady && choice === undefined
          return (
            <article className="mgmt-session-card" key={session.session}>
              <div className="mgmt-session-head">
                <div>
                  <b>{sessionTitle}</b>
                  <span className={unavailable ? 'mgmt-warning' : 'mgmt-hint'}>
                    {unavailable ? 'Sessão indisponível no DSH' : workspaceTitle}
                  </span>
                </div>
                <button type="button" className="mgmt-link" onClick={() => onRemoveSession(session.session)}>Desvincular</button>
              </div>
              <label className="mgmt-field">
                <span className="mgmt-label mgmt-label-small">Apelido (opcional)</span>
                <input
                  className="mgmt-input"
                  value={session.label}
                  placeholder={sessionTitle}
                  onChange={(event) => onAliasChange(session.session, event.target.value)}
                />
              </label>
            </article>
          )
        })}

        <div className="mgmt-two-actions">
          <button
            type="button"
            className="mgmt-btn mgmt-btn-outline mgmt-btn-grow"
            onClick={onAddExisting}
            disabled={catalogLoading || catalogError || catalog === null}
          >
            + Existente
          </button>
          <button
            type="button"
            className="mgmt-btn mgmt-btn-outline mgmt-btn-grow"
            onClick={onCreateSession}
            disabled={catalogLoading || catalogError || catalog === null}
          >
            Criar sessão
          </button>
        </div>
        <p className="mgmt-hint">Desvincular não apaga a sessão nem as conversas.</p>

        <button type="button" className="mgmt-danger-link" onClick={onRemoveContact}>Remover contato</button>
      </main>

      <footer className="mgmt-footer">
        <button type="button" className="mgmt-btn mgmt-btn-primary mgmt-btn-full" onClick={onDone}>Concluir contato</button>
      </footer>
    </div>
  )
}
