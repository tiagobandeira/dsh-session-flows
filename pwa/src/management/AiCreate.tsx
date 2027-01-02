import { useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, fetchGenerateFlow, isAuthError } from '../api'
import type { GeneratedFlow } from '../types'
import { aiErrorText } from './draft'
import type { CatalogLookup } from './types'

interface AiCreateProps {
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  hasUnsavedChanges: boolean
  onBack: () => void
  onApply: (flow: GeneratedFlow) => void
  onKeep: () => void
  onAuthExpired: () => void
  onCatalogRetry: () => void
}

interface AiFailure {
  title: string
  detail: string
}

function failureFrom(error: unknown): AiFailure {
  if (error instanceof ApiError) {
    if (error.code === 'sessions-required') return { title: 'Nenhuma sessão disponível', detail: 'Revise os workspaces marcados' }
    if (error.code === 'ai-unavailable') return { title: 'IA indisponível', detail: 'Tente de novo em instantes' }
    if (error.code === 'ai-invalid-proposal') return { title: 'Proposta inválida', detail: 'Repetiu sessão ou contato' }
    if (error.code === 'ai-generation-failed') return { title: 'Não foi possível gerar', detail: 'Tente de novo em instantes' }
    if (error.code === 'objective-required') return { title: 'Descreva o objetivo', detail: aiErrorText(error) }
    if (error.code === 'objective-too-long') return { title: 'O objetivo é longo demais', detail: aiErrorText(error) }
    if (error.kind === 'aborted') return { title: 'Demorou demais', detail: 'A geração foi interrompida' }
    if (error.kind === 'network') return { title: 'Sem conexão', detail: 'Não foi possível falar com o Harness' }
  }
  return { title: 'Não foi possível gerar', detail: aiErrorText(error) }
}

export function AiCreate({
  catalog,
  catalogLoading,
  catalogError,
  hasUnsavedChanges,
  onBack,
  onApply,
  onKeep,
  onAuthExpired,
  onCatalogRetry,
}: AiCreateProps) {
  const [objective, setObjective] = useState('')
  const [selectedWorkspaces, setSelectedWorkspaces] = useState<Set<string>>(() => new Set())
  const [initialized, setInitialized] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<AiFailure | null>(null)
  const [generated, setGenerated] = useState<GeneratedFlow | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  const workspaces = useMemo(() => (catalog?.workspaces ?? []).filter(workspace => workspace.sessions.length > 0), [catalog])

  useEffect(() => {
    if (initialized || catalog === null) return
    setSelectedWorkspaces(new Set(workspaces.map(workspace => workspace.id)))
    setInitialized(true)
  }, [catalog, initialized, workspaces])

  useEffect(() => () => {
    controllerRef.current?.abort()
  }, [])

  const selectedSessionCount = workspaces.reduce((total, workspace) => (
    selectedWorkspaces.has(workspace.id) ? total + workspace.sessions.length : total
  ), 0)
  const tooMany = selectedSessionCount > 500
  const objectiveLength = objective.length
  const objectiveTooLong = objectiveLength > 12_000
  const canGenerate = objective.trim() !== ''
    && selectedSessionCount > 0
    && !tooMany
    && !objectiveTooLong
    && !busy
    && catalog !== null
    && !catalogError

  function toggleWorkspace(workspaceId: string) {
    setSelectedWorkspaces((current) => {
      const next = new Set(current)
      if (next.has(workspaceId)) next.delete(workspaceId)
      else next.add(workspaceId)
      return next
    })
  }

  async function generate() {
    if (!canGenerate || catalog === null) return
    const sessions: Array<{ id: string; title: string; workspace: string; workspaceTitle: string }> = []
    for (const workspace of workspaces) {
      if (!selectedWorkspaces.has(workspace.id)) continue
      for (const session of catalog.sessionsByWorkspace.get(workspace.id) ?? []) {
        sessions.push({
          id: session.id,
          title: session.title?.trim() || session.id,
          workspace: session.workspacePath,
          workspaceTitle: session.workspaceTitle,
        })
      }
    }
    if (sessions.length === 0) {
      setFailure({ title: 'Nenhuma sessão disponível', detail: 'Revise os workspaces marcados' })
      return
    }
    const controller = new AbortController()
    controllerRef.current = controller
    setBusy(true)
    setFailure(null)
    setGenerated(null)
    try {
      const result = await fetchGenerateFlow(objective, sessions, controller.signal)
      if (controller.signal.aborted) return
      if (hasUnsavedChanges) {
        setGenerated(result.flow)
      } else {
        onApply(result.flow)
      }
    } catch (caught) {
      if (controller.signal.aborted) return
      if (isAuthError(caught)) {
        onAuthExpired()
        return
      }
      setFailure(failureFrom(caught))
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      setBusy(false)
    }
  }

  function cancelGeneration() {
    controllerRef.current?.abort()
    controllerRef.current = null
    setBusy(false)
    setFailure(null)
    setGenerated(null)
  }

  function handleBack() {
    if (busy) {
      controllerRef.current?.abort()
      controllerRef.current = null
    }
    onBack()
  }

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={handleBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Criar com IA</h1>
          <span>Gera uma proposta para revisar</span>
        </div>
      </header>

      <main className="mgmt-main">
        {generated !== null ? (
          <div className="mgmt-confirm-card">
            <b>Substituir o que está no formulário?</b>
            <span>Há alterações não salvas.</span>
            <div className="mgmt-two-actions">
              <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onKeep}>Manter o meu</button>
              <button type="button" className="mgmt-btn mgmt-btn-primary mgmt-btn-grow" onClick={() => onApply(generated)}>Substituir</button>
            </div>
          </div>
        ) : null}
        {generated === null ? (
          <>
            {busy ? (
              <div className="mgmt-progress-card" role="status">
                <b>Montando a proposta...</b>
                <span>Pode levar alguns minutos. Seu formulário não muda até você aceitar.</span>
                <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={cancelGeneration}>
                  Cancelar geração
                </button>
              </div>
            ) : null}
            {failure !== null ? (
              <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
                <b>{failure.title}</b>
                <span>{failure.detail}</span>
                <button type="button" className="mgmt-link" onClick={() => { void generate() }}>Tentar de novo</button>
              </div>
            ) : null}
            {catalogLoading ? <p className="mgmt-hint">Carregando workspaces e sessões…</p> : null}
            {catalogError ? (
              <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
                <b>Catálogo indisponível</b>
                <span>Não carregou workspaces e sessões</span>
                <button type="button" className="mgmt-link" onClick={onCatalogRetry}>Tentar de novo</button>
              </div>
            ) : null}
            {catalog !== null && workspaces.length === 0 ? (
              <div className="mgmt-state-card mgmt-state-card-compact">
                <b>Nenhum workspace ou sessão</b>
                <span>Crie uma sessão para começar</span>
              </div>
            ) : null}
            {!busy ? (
              <>
                <label className="mgmt-field">
                  <span className="mgmt-label">Objetivo (obrigatório)</span>
                  <textarea
                    className={`mgmt-textarea${objectiveTooLong ? ' mgmt-input-error' : ''}`}
                    value={objective}
                    rows={4}
                    onChange={(event) => setObjective(event.target.value)}
                    disabled={busy}
                  />
                  <span className={`mgmt-hint${objectiveTooLong ? ' mgmt-error-text' : ''}`}>
                    {objectiveLength.toLocaleString('pt-BR')} / 12.000
                  </span>
                </label>

                <h2 className="mgmt-subheading">Sessões que a IA pode escolher</h2>
                {workspaces.map((workspace) => (
                  <label className="mgmt-workspace-row" key={workspace.id}>
                    <input
                      type="checkbox"
                      checked={selectedWorkspaces.has(workspace.id)}
                      disabled={busy}
                      onChange={() => toggleWorkspace(workspace.id)}
                    />
                    <span>
                      <b>{workspace.title}</b>
                      <span>{workspace.sessions.length === 1 ? '1 sessão' : `${workspace.sessions.length} sessões`}</span>
                    </span>
                  </label>
                ))}
                {selectedSessionCount === 0 && workspaces.length > 0 ? (
                  <div className="mgmt-state-card mgmt-state-card-compact">
                    <b>Nenhuma sessão disponível</b>
                    <span>Revise os workspaces marcados</span>
                  </div>
                ) : null}
                <p className="mgmt-hint">
                  {selectedSessionCount} selecionadas · máx. 500 sessões e 20 contatos
                </p>
                {tooMany ? <div className="mgmt-notice mgmt-notice-error">Selecione no máximo 500 sessões.</div> : null}
                <div className="mgmt-info-box mgmt-info-box-blue">
                  A IA não cria sessões, não repete sessões e não salva nada.
                </div>
              </>
            ) : null}
          </>
        ) : null}
      </main>

      {generated === null && !busy ? (
        <footer className="mgmt-footer">
          <button
            type="button"
            className="mgmt-btn mgmt-btn-primary mgmt-btn-full"
            disabled={!canGenerate}
            onClick={() => { void generate() }}
          >
            Gerar proposta
          </button>
        </footer>
      ) : null}
    </div>
  )
}
