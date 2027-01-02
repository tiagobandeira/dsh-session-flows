import { useEffect, useState } from 'react'
import { sessionCreateErrorText } from './draft'
import type { CatalogLookup } from './types'

interface NewSessionProps {
  contactName: string
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  onBack: () => void
  onCreate: (request: { title: string; workspaceId: string; presetId: string }) => Promise<void>
}

export function NewSession({
  contactName,
  catalog,
  catalogLoading,
  catalogError,
  onBack,
  onCreate,
}: NewSessionProps) {
  const [title, setTitle] = useState(contactName.trim())
  const [workspaceId, setWorkspaceId] = useState('')
  const [presetId, setPresetId] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (workspaceId !== '' || catalog === null) return
    setWorkspaceId(catalog.workspaces[0]?.id ?? '')
  }, [catalog, workspaceId])

  useEffect(() => {
    if (title !== '' || contactName.trim() === '') return
    setTitle(contactName.trim())
  }, [contactName, title])

  const availablePresets = catalog?.presets.filter(preset => preset.broken === null) ?? []

  async function submit() {
    if (creating) return
    if (workspaceId === '') {
      setError('Selecione um workspace.')
      return
    }
    setCreating(true)
    setError(null)
    try {
      await onCreate({ title, workspaceId, presetId })
    } catch (caught) {
      setError(sessionCreateErrorText(caught))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Nova sessão DSH</h1>
          <span>Para {contactName.trim() === '' ? 'este contato' : contactName.trim()}</span>
        </div>
      </header>

      <main className="mgmt-main">
        {catalogLoading ? <p className="mgmt-hint">Carregando workspaces e sessões…</p> : null}
        {catalogError ? (
          <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
            <b>Catálogo indisponível</b>
            <span>Não carregou workspaces e sessões</span>
          </div>
        ) : null}
        {catalog !== null && catalog.workspaces.length === 0 ? (
          <div className="mgmt-state-card mgmt-state-card-compact">
            <b>Nenhum workspace ou sessão</b>
            <span>Crie uma sessão para começar</span>
          </div>
        ) : null}

        <label className="mgmt-field">
          <span className="mgmt-label">Título (opcional)</span>
          <input
            className="mgmt-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={creating}
          />
          <span className="mgmt-hint">Aparece na barra lateral do DSH</span>
        </label>

        <label className="mgmt-field">
          <span className="mgmt-label">Workspace (obrigatório)</span>
          <select
            className="mgmt-input"
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
            disabled={creating || catalog === null}
          >
            {catalog?.workspaces.map(workspace => (
              <option key={workspace.id} value={workspace.id}>{workspace.title || workspace.path}</option>
            ))}
          </select>
        </label>

        <label className="mgmt-field">
          <span className="mgmt-label">Preset do agente (opcional)</span>
          <select
            className="mgmt-input"
            value={presetId}
            onChange={(event) => setPresetId(event.target.value)}
            disabled={creating || catalog === null}
          >
            <option value="">Padrão do DSH</option>
            {availablePresets.map(preset => (
              <option key={preset.id} value={preset.id}>{preset.name || preset.id}</option>
            ))}
          </select>
        </label>

        <div className="mgmt-info-box mgmt-warning-box">
          Ao confirmar, uma sessão <b>real</b> é criada no DSH. Ela continua lá mesmo se você descartar o fluxo.
        </div>

        {creating ? (
          <div className="mgmt-state-card mgmt-state-card-compact" role="status">
            <b>Criando sessão...</b>
            <span>Salvar fica bloqueado até a criação terminar</span>
          </div>
        ) : null}
        {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
      </main>

      <footer className="mgmt-footer">
        <div className="mgmt-footer-row">
          <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onBack} disabled={creating}>
            Cancelar
          </button>
          <button
            type="button"
            className="mgmt-btn mgmt-btn-primary mgmt-btn-grow"
            onClick={() => { void submit() }}
            disabled={creating || catalog === null || catalogError || workspaceId === ''}
          >
            {creating ? 'Criando…' : 'Criar sessão real'}
          </button>
        </div>
      </footer>
    </div>
  )
}
