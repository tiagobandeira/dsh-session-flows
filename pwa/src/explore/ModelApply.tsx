import { useMemo, useState } from 'react'
import { ApiError, createDshSession } from '../api'
import { NewSession } from '../management/NewSession'
import { sessionDisplayTitle } from '../management/draft'
import type { CatalogLookup, CatalogSessionChoice } from '../management/types'
import { generatedFlowFromApply } from './helpers'
import type { ExploreApplySource, ExploreChosenSession } from './types'

interface ModelApplyProps {
  source: ExploreApplySource
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  onRefreshCatalog: () => void
  onBack: () => void
  onContinue: (flow: ReturnType<typeof generatedFlowFromApply>) => void
  onAuthExpired: () => void
}

export function ModelApply({
  source,
  catalog,
  catalogLoading,
  catalogError,
  onRefreshCatalog,
  onBack,
  onContinue,
  onAuthExpired,
}: ModelApplyProps) {
  const [chosen, setChosen] = useState<Array<ExploreChosenSession | null>>(() => (
    source.agents.map(agent => (agent.initialSession === null || agent.initialSession === undefined
      ? null
      : {
        label: agent.initialSession.label ?? '',
        workspace: agent.initialSession.workspace,
        session: agent.initialSession.session,
        title: agent.initialSession.title ?? agent.initialSession.session,
        workspaceTitle: agent.initialSession.workspaceTitle ?? '',
      }))
  ))
  const [pickerIndex, setPickerIndex] = useState<number | null>(null)
  const [creatingIndex, setCreatingIndex] = useState<number | null>(null)

  const chosenCount = chosen.filter(session => session !== null).length
  const missingCount = source.agents.length - chosenCount

  function select(index: number, choice: CatalogSessionChoice) {
    setChosen(current => current.map((session, position) => (position === index
      ? {
        label: '',
        workspace: choice.workspacePath,
        session: choice.id,
        title: sessionDisplayTitle(choice, choice.id),
        workspaceTitle: choice.workspaceTitle,
      }
      : session)))
    setPickerIndex(null)
  }

  async function createFor(index: number, request: { title: string; workspaceId: string; presetId: string }) {
    const workspace = catalog?.workspaces.find(item => item.id === request.workspaceId)
    if (workspace === undefined) throw new ApiError('response')
    try {
      const created = await createDshSession(
        request.workspaceId,
        request.presetId === '' ? null : request.presetId,
        request.title,
      )
      const requested = request.title.trim()
      const title = created.titleError === null
        ? (requested || created.title || created.sessionId)
        : (created.title ?? (requested || created.sessionId))
      setChosen(current => current.map((session, position) => (position === index
        ? {
          label: '',
          workspace: workspace.path,
          session: created.sessionId,
          title,
          workspaceTitle: workspace.title || workspace.path,
        }
        : session)))
      setCreatingIndex(null)
      setPickerIndex(null)
      onRefreshCatalog()
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'auth') onAuthExpired()
      throw error
    }
  }

  if (creatingIndex !== null) {
    const agent = source.agents[creatingIndex]
    if (agent === undefined) return null
    return (
      <NewSession
        contactName={agent.name}
        catalog={catalog}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        onBack={() => setCreatingIndex(null)}
        onCreate={(request) => createFor(creatingIndex, request)}
      />
    )
  }

  if (pickerIndex !== null) {
    const agent = source.agents[pickerIndex]
    if (agent === undefined) return null
    const usedByOther = new Map<string, string>()
    chosen.forEach((session, index) => {
      if (index === pickerIndex || session === null) return
      usedByOther.set(session.session, source.agents[index]?.name ?? 'outro contato')
    })
    return (
      <ModelSessionPicker
        agentName={agent.name}
        current={chosen[pickerIndex] ?? null}
        usedByOther={usedByOther}
        catalog={catalog}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        onBack={() => setPickerIndex(null)}
        onRetry={onRefreshCatalog}
        onSelect={(choice) => select(pickerIndex, choice)}
        onCreate={() => {
          setPickerIndex(null)
          setCreatingIndex(pickerIndex)
        }}
      />
    )
  }

  return (
    <div className="mgmt-screen explore-detail">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Escolher as conversas</h1>
          <span>{source.name} · {chosenCount} de {source.agents.length}</span>
        </div>
      </header>

      <main className="mgmt-main explore-apply-main">
        <p className="explore-note">
          {source.origin === 'model'
            ? 'O modelo não muda. Este será um fluxo novo.'
            : 'A sugestão não muda. Este será um fluxo novo.'}
        </p>

        {catalogLoading ? <p className="mgmt-hint">Carregando workspaces e sessões…</p> : null}
        {catalogError ? (
          <div className="mgmt-state-card mgmt-state-card-compact" role="alert">
            <b>Catálogo indisponível</b>
            <span>Não carregou workspaces e sessões para escolher.</span>
            <button type="button" className="mgmt-link" onClick={onRefreshCatalog}>Tentar de novo</button>
          </div>
        ) : null}

        {source.agents.map((agent, index) => {
          const selected = chosen[index] ?? null
          const workspaceTitle = selected?.workspaceTitle.trim() !== '' && selected?.workspaceTitle !== undefined
            ? selected.workspaceTitle
            : (catalog?.workspaces.find(workspace => workspace.path === selected?.workspace)?.path ?? selected?.workspace ?? '')
          return (
            <section className={`explore-apply-card${selected === null ? ' is-open' : ' is-chosen'}`} key={`${agent.name}-${index}`}>
              <div className="explore-apply-head">
                <b>{agent.name}</b>
                <span className={selected === null ? 'explore-open' : 'explore-chosen'}>
                  {selected === null ? 'em aberto' : '✓ escolhida'}
                </span>
              </div>
              {agent.sessionHint.trim() !== '' ? (
                <p className="explore-apply-hint">Espera: {agent.sessionHint}</p>
              ) : null}
              <button type="button" className="explore-session-select" onClick={() => setPickerIndex(index)}>
                {selected === null ? (
                  <>
                    <b>Selecionar sessão</b>
                    <span>Escolher existente ou criar nova</span>
                  </>
                ) : (
                  <>
                    <b>{selected.title}</b>
                    <span>{workspaceTitle}</span>
                  </>
                )}
                <span className="explore-session-chevron">▾</span>
              </button>
            </section>
          )
        })}
      </main>

      <footer className="mgmt-footer explore-detail-footer">
        {missingCount > 0 ? (
          <p className="explore-missing">{missingCount === 1 ? 'Falta 1 sessão' : `Faltam ${missingCount} sessões`}</p>
        ) : (
          <p className="explore-ready">Tudo pronto.</p>
        )}
        <button
          type="button"
          className="mgmt-btn mgmt-btn-primary mgmt-btn-full"
          disabled={missingCount > 0}
          onClick={() => onContinue(generatedFlowFromApply(source, chosen))}
        >
          Continuar no editor
        </button>
      </footer>
    </div>
  )
}

interface ModelSessionPickerProps {
  agentName: string
  current: ExploreChosenSession | null
  usedByOther: Map<string, string>
  catalog: CatalogLookup | null
  catalogLoading: boolean
  catalogError: boolean
  onBack: () => void
  onRetry: () => void
  onSelect: (choice: CatalogSessionChoice) => void
  onCreate: () => void
}

function ModelSessionPicker({
  agentName,
  current,
  usedByOther,
  catalog,
  catalogLoading,
  catalogError,
  onBack,
  onRetry,
  onSelect,
  onCreate,
}: ModelSessionPickerProps) {
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    if (catalog === null) return []
    const needle = query.trim().toLocaleLowerCase()
    return catalog.workspaces
      .map(workspace => ({
        workspace,
        sessions: (catalog.sessionsByWorkspace.get(workspace.id) ?? [])
          .filter(session => (
            needle === ''
            || sessionDisplayTitle(session, session.id).toLocaleLowerCase().includes(needle)
            || session.workspaceTitle.toLocaleLowerCase().includes(needle)
            || session.workspacePath.toLocaleLowerCase().includes(needle)
          )),
      }))
      .filter(group => group.sessions.length > 0)
  }, [catalog, query])

  return (
    <div className="mgmt-screen explore-detail">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Escolher sessão</h1>
          <span>Para {agentName}</span>
        </div>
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
            <button type="button" className="mgmt-link" onClick={onRetry}>Tentar de novo</button>
          </div>
        ) : null}

        {!catalogLoading && !catalogError && catalog !== null && groups.length === 0 ? (
          <div className="mgmt-state-card mgmt-state-card-compact">
            <b>{query.trim() === '' ? 'Nenhuma sessão disponível' : 'Nenhuma sessão encontrada'}</b>
            <span>{query.trim() === '' ? 'Crie uma sessão para começar' : 'Tente outro título ou workspace'}</span>
            <button type="button" className="mgmt-link" onClick={onCreate}>Criar sessão no DSH</button>
          </div>
        ) : null}

        {groups.map(({ workspace, sessions }) => (
          <section className="mgmt-session-group" key={workspace.id}>
            <span className="mgmt-group-title">{workspace.title}</span>
            {sessions.map((session) => {
              const other = usedByOther.get(session.id)
              const isCurrent = current?.session === session.id
              const disabled = other !== undefined
              return (
                <button
                  type="button"
                  className={`explore-pick-row${disabled ? ' is-disabled' : ''}${isCurrent ? ' is-current' : ''}`}
                  key={session.id}
                  disabled={disabled}
                  onClick={() => onSelect(session)}
                >
                  <span className="explore-pick-copy">
                    <b>{sessionDisplayTitle(session, session.id)}</b>
                    <span>{session.workspaceTitle}</span>
                  </span>
                  <span className="explore-pick-status">
                    {isCurrent ? 'Escolhida' : other !== undefined ? `Em uso por ${other}` : 'Disponível'}
                  </span>
                </button>
              )
            })}
          </section>
        ))}

        <button type="button" className="mgmt-link mgmt-link-center" onClick={onCreate}>
          Não achou? Criar sessão no DSH
        </button>
      </main>
    </div>
  )
}
