import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ApiError,
  cancelExplore,
  discardExploreSuggestion,
  fetchCatalog,
  fetchExploreJob,
  fetchExploreModels,
  fetchExploreSuggestions,
  isAuthError,
  startExplore,
} from '../api'
import { buildCatalogLookup } from '../management/draft'
import type { CatalogLookup } from '../management/types'
import type { GeneratedFlow } from '../types'
import { ModelApply } from './ModelApply'
import { ModelDetail } from './ModelDetail'
import { ModelEditor } from './ModelEditor'
import { SuggestionDetail } from './SuggestionDetail'
import {
  applySourceFromModel,
  applySourceFromSuggestion,
  describeError,
  exploreErrorView,
  flowFromSuggestion,
  suggestionCardEvidence,
} from './helpers'
import type { ExploreApplySource, ExploreModel, ExploreSuggestion } from './types'

interface ExploreScreenProps {
  onOpenBase: (flow: GeneratedFlow, notice: string) => void
  onAuthExpired: () => void
  onNestedChange: (nested: boolean) => void
}

type ExploreTab = 'default' | 'mine' | 'generated'

type BackView =
  | { kind: 'main' }
  | { kind: 'model'; model: ExploreModel }
  | { kind: 'suggestion'; suggestion: ExploreSuggestion }

type View =
  | { kind: 'main' }
  | { kind: 'model'; model: ExploreModel }
  | { kind: 'apply'; source: ExploreApplySource; back: BackView }
  | { kind: 'suggestion'; suggestion: ExploreSuggestion }
  | { kind: 'editor'; model: ExploreModel }

const STAGES: Array<{ key: string; label: string }> = [
  { key: 'reading', label: 'Lendo sessões e workspaces recentes' },
  { key: 'understanding', label: 'Entendendo os assuntos' },
  { key: 'finding', label: 'Procurando temas que se repetem' },
  { key: 'selecting', label: 'Selecionando sessões' },
  { key: 'building', label: 'Montando a proposta' },
  { key: 'validating', label: 'Validando o fluxo' },
]

export function ExploreScreen({ onOpenBase, onAuthExpired, onNestedChange }: ExploreScreenProps) {
  const [models, setModels] = useState<{ defaults: ExploreModel[]; mine: ExploreModel[] }>({
    defaults: [],
    mine: [],
  })
  const [modelsLoading, setModelsLoading] = useState(true)
  const [modelsError, setModelsError] = useState(false)
  const [suggestions, setSuggestions] = useState<ExploreSuggestion[]>([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(true)
  const [suggestionsError, setSuggestionsError] = useState(false)
  const [catalog, setCatalog] = useState<CatalogLookup | null>(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState(false)
  const [tab, setTab] = useState<ExploreTab>('default')
  const [view, setView] = useState<View>({ kind: 'main' })
  const [analysis, setAnalysis] = useState<{ jobId: string; stage: string } | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [suggestionBusy, setSuggestionBusy] = useState(false)
  const [suggestionError, setSuggestionError] = useState<string | null>(null)
  const onAuthExpiredRef = useRef(onAuthExpired)
  onAuthExpiredRef.current = onAuthExpired

  async function loadModels() {
    setModelsLoading(true)
    setModelsError(false)
    try {
      const payload = await fetchExploreModels()
      setModels({ defaults: payload.defaultModels, mine: payload.userModels })
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
      setModelsError(true)
    } finally {
      setModelsLoading(false)
    }
  }

  async function loadSuggestions() {
    setSuggestionsLoading(true)
    setSuggestionsError(false)
    try {
      const payload = await fetchExploreSuggestions()
      setSuggestions(payload.suggestions)
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
      setSuggestionsError(true)
    } finally {
      setSuggestionsLoading(false)
    }
  }

  async function loadCatalog() {
    setCatalogLoading(true)
    setCatalogError(false)
    try {
      const payload = await fetchCatalog()
      if (payload.catalogError || payload.catalog === null) {
        setCatalog(null)
        setCatalogError(true)
      } else {
        setCatalog(buildCatalogLookup(payload.catalog))
      }
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
      setCatalogError(true)
    } finally {
      setCatalogLoading(false)
    }
  }

  useEffect(() => {
    void Promise.all([loadModels(), loadSuggestions(), loadCatalog()])
    // The Explore tab loads its own snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    onNestedChange(view.kind !== 'main' || analysis !== null)
  }, [view.kind, analysis, onNestedChange])

  useEffect(() => {
    if (analysis === null) return
    const jobId = analysis.jobId
    let alive = true
    let timer: number | undefined

    async function tick() {
      try {
        const job = await fetchExploreJob(jobId)
        if (!alive) return
        if (job.status === 'running') {
          setAnalysis(current => (current !== null && current.jobId === jobId
            ? { jobId, stage: job.stage ?? current.stage }
            : current))
          timer = window.setTimeout(() => { void tick() }, 650)
          return
        }
        if (job.status === 'done') {
          let next: ExploreSuggestion[] | null = null
          try {
            const payload = await fetchExploreSuggestions()
            if (!alive) return
            next = payload.suggestions
            setSuggestions(next)
            setSuggestionsError(false)
            setSuggestionsLoading(false)
          } catch (error) {
            if (isAuthError(error)) {
              onAuthExpiredRef.current()
              return
            }
            setSuggestionsError(true)
          }
          if (!alive) return
          setAnalysis(null)
          setAnalysisError(null)
          setTab('generated')
          setSuggestionError(null)
          if (next !== null) {
            const created = typeof job.suggestionId === 'string'
              ? next.find(item => item.id === job.suggestionId)
              : undefined
            if (created !== undefined) {
              setView({ kind: 'suggestion', suggestion: created })
              return
            }
          }
          setView({ kind: 'main' })
          return
        }
        setAnalysis(null)
        if (job.status === 'error') {
          setAnalysisError(job.error ?? 'ai-generation-failed')
          setTab('generated')
          setView({ kind: 'main' })
        }
      } catch (error) {
        if (!alive) return
        setAnalysis(null)
        if (isAuthError(error)) {
          onAuthExpiredRef.current()
          return
        }
        setAnalysisError('ai-generation-failed')
        setTab('generated')
        setView({ kind: 'main' })
      }
    }

    timer = window.setTimeout(() => { void tick() }, 350)
    return () => {
      alive = false
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [analysis?.jobId])

  async function beginAnalysis() {
    if (starting || analysis !== null) return
    setStarting(true)
    setAnalysisError(null)
    setSuggestionError(null)
    try {
      const started = await startExplore()
      setAnalysis({ jobId: started.jobId, stage: started.stage ?? 'reading' })
      setView({ kind: 'main' })
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
      const code = error instanceof ApiError && typeof error.code === 'string' ? error.code : 'ai-generation-failed'
      setAnalysisError(code)
      setTab('generated')
      setView({ kind: 'main' })
    } finally {
      setStarting(false)
    }
  }

  async function cancelAnalysis() {
    if (analysis === null || cancelling) return
    setCancelling(true)
    const jobId = analysis.jobId
    try {
      await cancelExplore(jobId)
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
    } finally {
      setCancelling(false)
      setAnalysis(current => (current !== null && current.jobId === jobId ? null : current))
    }
  }

  async function discardSuggestion(suggestion: ExploreSuggestion) {
    if (suggestionBusy) return
    setSuggestionBusy(true)
    setSuggestionError(null)
    try {
      await discardExploreSuggestion(suggestion.id)
      setSuggestions(current => current.filter(item => item.id !== suggestion.id))
      setView({ kind: 'main' })
      setTab('generated')
    } catch (error) {
      if (isAuthError(error)) {
        onAuthExpiredRef.current()
        return
      }
      setSuggestionError(describeError(error, 'Não foi possível descartar a sugestão.'))
    } finally {
      setSuggestionBusy(false)
    }
  }

  function openModel(model: ExploreModel) {
    setView({ kind: 'model', model })
  }

  function applyModel(model: ExploreModel, back: BackView) {
    setView({ kind: 'apply', source: applySourceFromModel(model), back })
  }

  function renderDefaultTab(): ReactNode {
    if (modelsLoading) {
      return <div className="mgmt-state-card explore-state-card"><b>Carregando modelos…</b><span>Buscando os modelos padrão e os seus.</span></div>
    }
    if (modelsError) {
      return (
        <div className="mgmt-state-card explore-state-card" role="alert">
          <b>Não foi possível carregar os modelos</b>
          <span>Os modelos são servidos pelo Host.</span>
          <button type="button" className="mgmt-link" onClick={() => { void loadModels() }}>Tentar de novo</button>
        </div>
      )
    }
    if (models.defaults.length === 0) {
      return (
        <div className="mgmt-state-card explore-state-card">
          <b>Nenhum modelo padrão disponível</b>
          <span>Tente atualizar.</span>
          <button type="button" className="mgmt-link" onClick={() => { void loadModels() }}>Tentar de novo</button>
        </div>
      )
    }
    return (
      <>
        <div className="explore-intro-box">
          Um <b>fluxo</b> é uma equipe: um orquestrador coordena, cada contato usa uma conversa sua do DSH.
        </div>
        {models.defaults.map(model => (
          <button type="button" className="explore-model-card" key={model.id} onClick={() => openModel(model)}>
            <span className="explore-model-card-copy">
              <b>{model.name}</b>
              <span>{model.tagline}</span>
              <span className="explore-model-team">{model.teamLabel}</span>
            </span>
            <span className="explore-chevron" aria-hidden="true">›</span>
          </button>
        ))}
      </>
    )
  }

  function renderMineTab(): ReactNode {
    if (modelsLoading) {
      return <div className="mgmt-state-card explore-state-card"><b>Carregando modelos…</b><span>Buscando seus modelos.</span></div>
    }
    if (modelsError) {
      return (
        <div className="mgmt-state-card explore-state-card" role="alert">
          <b>Não foi possível carregar seus modelos</b>
          <span>Os modelos são servidos pelo Host.</span>
          <button type="button" className="mgmt-link" onClick={() => { void loadModels() }}>Tentar de novo</button>
        </div>
      )
    }
    if (models.mine.length === 0) {
      return (
        <div className="mgmt-state-card explore-state-card explore-empty-card">
          <b>Nenhum modelo seu ainda</b>
          <span>Em um fluxo aberto, toque em ⋯ → “Salvar como modelo”. Ele vem para cá sem as sessões.</span>
        </div>
      )
    }
    return (
      <>
        {models.mine.map(model => (
          <section className="explore-my-card" key={model.id}>
            <b>{model.name}</b>
            <span>
              {model.agents.length === 1 ? '1 contato' : `${model.agents.length} contatos`}
              {model.stages.length > 0
                ? model.stages.length === 1 ? ' · 1 etapa' : ` · ${model.stages.length} etapas`
                : ''}
            </span>
            <div className="explore-my-actions">
              <button
                type="button"
                className="mgmt-btn mgmt-btn-primary"
                onClick={() => applyModel(model, { kind: 'main' })}
              >
                Usar como base
              </button>
              <button
                type="button"
                className="mgmt-btn mgmt-btn-outline"
                onClick={() => setView({ kind: 'editor', model })}
              >
                Editar
              </button>
            </div>
          </section>
        ))}
        <p className="explore-note">Usar como base não altera o original.</p>
      </>
    )
  }

  function renderGeneratedTab(): ReactNode {
    if (suggestionsLoading) {
      return <div className="mgmt-state-card explore-state-card"><b>Carregando sugestões…</b><span>Buscando as sugestões anteriores.</span></div>
    }
    if (suggestionsError) {
      return (
        <div className="mgmt-state-card explore-state-card" role="alert">
          <b>Não foi possível carregar as sugestões</b>
          <span>Tente de novo.</span>
          <button type="button" className="mgmt-link" onClick={() => { void loadSuggestions() }}>Tentar de novo</button>
        </div>
      )
    }
    const errorView = analysisError === null ? null : exploreErrorView(analysisError)
    return (
      <>
        {errorView !== null && suggestions.length > 0 ? (
          <div className="explore-error-banner" role="alert">
            <span>A última análise falhou. As sugestões anteriores continuam aqui.</span>
            <button type="button" className="mgmt-link" onClick={() => { void beginAnalysis() }} disabled={starting}>
              Tentar de novo
            </button>
          </div>
        ) : null}
        {errorView !== null && suggestions.length === 0 ? (
          <div className="mgmt-state-card explore-state-card" role="alert">
            <b>{errorView.title}</b>
            <span>{errorView.body}</span>
            {errorView.action === 'defaults' ? (
              <button type="button" className="mgmt-link" onClick={() => setTab('default')}>Ver modelos padrão</button>
            ) : (
              <button type="button" className="mgmt-link" onClick={() => { void beginAnalysis() }} disabled={starting}>
                Tentar de novo
              </button>
            )}
          </div>
        ) : null}
        {suggestions.length === 0 && errorView === null ? (
          <div className="mgmt-state-card explore-state-card explore-empty-card">
            <b>Nenhuma sugestão ainda</b>
            <span>Toque em “Me sugira um fluxo”. A IA olha suas sessões recentes e propõe uma equipe.</span>
          </div>
        ) : null}
        {suggestions.map(suggestion => (
          <button
            type="button"
            className="explore-suggestion-card"
            key={suggestion.id}
            onClick={() => {
              setSuggestionError(null)
              setView({ kind: 'suggestion', suggestion })
            }}
          >
            <span className="explore-model-card-copy">
              <b>{suggestion.name}</b>
              <span>{suggestionCardEvidence(suggestion)}</span>
              <span className="explore-suggestion-count">
                {suggestion.agents.length === 1 ? '1 contato' : `${suggestion.agents.length} contatos`}
              </span>
            </span>
            <span className="explore-chevron" aria-hidden="true">›</span>
          </button>
        ))}
      </>
    )
  }

  if (view.kind === 'model') {
    return (
      <ModelDetail
        model={view.model}
        onBack={() => setView({ kind: 'main' })}
        onUseBase={() => applyModel(view.model, { kind: 'model', model: view.model })}
      />
    )
  }

  if (view.kind === 'apply') {
    return (
      <ModelApply
        source={view.source}
        catalog={catalog}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        onRefreshCatalog={() => { void loadCatalog() }}
        onBack={() => setView(view.back)}
        onContinue={(flow) => {
          onOpenBase(
            flow,
            view.source.origin === 'model'
              ? `Fluxo criado a partir de ${view.source.modelName}. Revise e salve.`
              : 'Fluxo da sugestão pronto para revisar e salvar.',
          )
        }}
        onAuthExpired={onAuthExpired}
      />
    )
  }

  if (view.kind === 'suggestion') {
    return (
      <SuggestionDetail
        suggestion={view.suggestion}
        busy={suggestionBusy}
        error={suggestionError}
        onBack={() => setView({ kind: 'main' })}
        onReview={() => onOpenBase(flowFromSuggestion(view.suggestion), 'Sugestão da IA pronta para revisar e salvar.')}
        onUseBase={() => setView({
          kind: 'apply',
          source: applySourceFromSuggestion(view.suggestion),
          back: { kind: 'suggestion', suggestion: view.suggestion },
        })}
        onDiscard={() => { void discardSuggestion(view.suggestion) }}
      />
    )
  }

  if (view.kind === 'editor') {
    return (
      <ModelEditor
        model={view.model}
        onBack={() => setView({ kind: 'main' })}
        onSaved={(saved) => {
          setModels(current => ({
            ...current,
            mine: [saved, ...current.mine.filter(model => model.id !== saved.id)]
              .sort((left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0)),
          }))
          setTab('mine')
          setView({ kind: 'model', model: saved })
        }}
        onAuthExpired={onAuthExpired}
      />
    )
  }

  const stageIndex = analysis === null
    ? 0
    : Math.max(0, STAGES.findIndex(stage => stage.key === analysis.stage))

  return (
    <>
      <div className="explore-screen">
        <header className="explore-header">
          <h1>Explorar</h1>
          <p>Fluxos prontos para entender e usar</p>
        </header>

        <div className="explore-tabs" role="tablist" aria-label="Modelos e sugestões">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'default'}
            className={`explore-tab${tab === 'default' ? ' is-active' : ''}`}
            onClick={() => setTab('default')}
          >
            Padrão
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mine'}
            className={`explore-tab${tab === 'mine' ? ' is-active' : ''}`}
            onClick={() => setTab('mine')}
          >
            Meus modelos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'generated'}
            className={`explore-tab${tab === 'generated' ? ' is-active' : ''}`}
            onClick={() => setTab('generated')}
          >
            Gerados
          </button>
        </div>

        <main className="explore-main">
          {tab === 'default' ? renderDefaultTab() : null}
          {tab === 'mine' ? renderMineTab() : null}
          {tab === 'generated' ? renderGeneratedTab() : null}
        </main>

        <footer className="explore-footer">
          <button
            type="button"
            className="explore-ai-button"
            onClick={() => { void beginAnalysis() }}
            disabled={starting}
          >
            <span aria-hidden="true">✦</span> {starting ? 'Iniciando…' : 'Me sugira um fluxo'}
          </button>
          <p>Não altera sessões nem salva nada sozinho</p>
        </footer>
      </div>

      {analysis !== null ? (
        <div className="explore-analysis-layer" role="dialog" aria-modal="true" aria-label="Procurando um fluxo para você">
          <section className="explore-analysis-sheet">
            <h2>Procurando um fluxo para você</h2>
            <p className="explore-analysis-sub">Pode levar alguns minutos.</p>
            <ul className="explore-analysis-stages">
              {STAGES.map((stage, index) => {
                const done = index < stageIndex
                const current = index === stageIndex
                return (
                  <li key={stage.key} className={current ? 'is-current' : done ? 'is-done' : undefined}>
                    <span className="explore-stage-mark" aria-hidden="true">{done ? '✓' : current ? '◌' : '○'}</span>
                    <span>{stage.label}</span>
                  </li>
                )
              })}
            </ul>
            <div className="explore-analysis-note">
              Usa só as sessões do seu DSH, não altera nenhuma e nada é salvo sem você.
            </div>
            <button
              type="button"
              className="mgmt-btn mgmt-btn-outline mgmt-btn-full"
              onClick={() => { void cancelAnalysis() }}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelando…' : 'Cancelar análise'}
            </button>
          </section>
        </div>
      ) : null}
    </>
  )
}
