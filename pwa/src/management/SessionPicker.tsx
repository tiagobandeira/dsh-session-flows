import { useMemo, useState } from 'react'
import { RefreshIcon } from '../icons'
import type { CatalogLookup, ContactDraft } from './types'
import { sessionDisplayTitle } from './draft'

interface SessionPickerProps {
  contact: ContactDraft
  usedByOtherContacts: Map<string, string>
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  onBack: () => void
  onRefresh: () => void
  onCatalogRetry: () => void
  onAdd: (selected: Array<{ workspace: string; session: string; label: string }>) => void
  onCreateSession: () => void
}

export function SessionPicker({
  contact,
  usedByOtherContacts,
  catalog,
  catalogLoading,
  catalogError,
  onBack,
  onRefresh,
  onCatalogRetry,
  onAdd,
  onCreateSession,
}: SessionPickerProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const currentSessions = new Set(contact.sessions.map(session => session.session))

  const groups = useMemo(() => {
    if (catalog === null) return []
    const needle = query.trim().toLocaleLowerCase()
    return catalog.workspaces
      .map((workspace) => {
        const sessions = (catalog.sessionsByWorkspace.get(workspace.id) ?? [])
          .filter((session) => (
            needle === ''
            || sessionDisplayTitle(session, session.id).toLocaleLowerCase().includes(needle)
            || session.workspaceTitle.toLocaleLowerCase().includes(needle)
            || session.workspacePath.toLocaleLowerCase().includes(needle)
          ))
        return { workspace, sessions }
      })
      .filter(group => group.sessions.length > 0)
  }, [catalog, query])

  function toggle(sessionId: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(sessionId)) next.delete(sessionId)
      else next.add(sessionId)
      return next
    })
  }

  function addSelected() {
    if (catalog === null || selected.size === 0) return
    const additions: Array<{ workspace: string; session: string; label: string }> = []
    for (const workspace of catalog.workspaces) {
      for (const session of catalog.sessionsByWorkspace.get(workspace.id) ?? []) {
        if (!selected.has(session.id)) continue
        additions.push({
          workspace: session.workspacePath,
          session: session.id,
          label: session.title?.trim() && session.title.trim() !== session.id ? session.title.trim() : '',
        })
      }
    }
    if (additions.length > 0) onAdd(additions)
  }

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Escolher sessão</h1>
          <span>Para {contact.name.trim() === '' ? 'este contato' : contact.name.trim()}</span>
        </div>
        <button type="button" className="mgmt-header-action" aria-label="Atualizar sessões" onClick={onRefresh}>
          <RefreshIcon size={20} />
        </button>
      </header>

      <main className="mgmt-main">
        <label className="mgmt-field">
          <span className="mgmt-label">Buscar por título ou workspace</span>
          <input
            className="mgmt-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {catalogLoading ? <p className="mgmt-hint">Carregando workspaces e sessões…</p> : null}
        {catalogError ? (
          <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
            <b>Catálogo indisponível</b>
            <span>Não carregou workspaces e sessões</span>
            <button type="button" className="mgmt-link" onClick={onCatalogRetry}>Tentar de novo</button>
          </div>
        ) : null}
        {!catalogLoading && !catalogError && catalog !== null && groups.length === 0 ? (
          <div className="mgmt-state-card mgmt-state-card-compact">
            <b>{query.trim() === '' ? 'Nenhuma sessão disponível' : 'Nenhuma sessão encontrada'}</b>
            <span>{query.trim() === '' ? 'Crie uma sessão para começar' : 'Tente outro título ou workspace'}</span>
            <button type="button" className="mgmt-link" onClick={onCreateSession}>Não achou? Criar sessão no DSH</button>
          </div>
        ) : null}

        {groups.map(({ workspace, sessions }) => (
          <section className="mgmt-session-group" key={workspace.id}>
            <span className="mgmt-group-title">{workspace.title}</span>
            {sessions.map((session) => {
              const other = usedByOtherContacts.get(session.id)
              const isCurrent = currentSessions.has(session.id)
              const disabled = isCurrent || other !== undefined
              const checked = isCurrent || selected.has(session.id)
              return (
                <label className={`mgmt-pick-row${disabled ? ' is-disabled' : ''}`} key={session.id}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggle(session.id)}
                  />
                  <span className="mgmt-pick-copy">
                    <b>{sessionDisplayTitle(session, session.id)}</b>
                    <span>{isCurrent ? 'Já neste contato' : other !== undefined ? `Em uso por ${other}` : 'Disponível'}</span>
                  </span>
                </label>
              )
            })}
          </section>
        ))}

        <button type="button" className="mgmt-link mgmt-link-center" onClick={onCreateSession}>
          Não achou? Criar sessão no DSH
        </button>
      </main>

      <footer className="mgmt-footer">
        <button
          type="button"
          className="mgmt-btn mgmt-btn-primary mgmt-btn-full"
          disabled={selected.size === 0}
          onClick={addSelected}
        >
          {selected.size === 0
            ? 'Adicionar sessão'
            : `Adicionar ${selected.size} ${selected.size === 1 ? 'sessão' : 'sessões'}`}
        </button>
      </footer>
    </div>
  )
}
