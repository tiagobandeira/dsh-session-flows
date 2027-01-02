import { RefreshIcon } from '../icons'
import type { Flow, FlowFileError } from '../types'
import { flowFileErrorView } from './draft'

interface FlowsListProps {
  flows: Flow[]
  errors: FlowFileError[]
  selectedFlowId: string | null
  loading: boolean
  loadError: string | null
  catalogLoading: boolean
  notice: string | null
  onBack: () => void
  onRefresh: () => void
  onRetry: () => void
  onNew: () => void
  onAi: () => void
  onOpen: (flowId: string) => void
  onEdit: (flowId: string) => void
  onInstructions: (flowId: string) => void
  onMore: (flow: Flow) => void
}

function unavailableCount(flow: Flow): number {
  let count = 0
  for (const agent of flow.agents) {
    for (const session of agent.sessions) if (session.available === false) count += 1
  }
  return count
}

function flowSubtitle(flow: Flow, selected: boolean, duplicate: boolean): string {
  const contacts = flow.agents.length
  const contactText = contacts === 1 ? '1 contato' : `${contacts} contatos`
  const unavailable = unavailableCount(flow)
  if (selected) {
    return `${contactText} · ${flow.file}${unavailable > 0 ? ` · ${unavailable} sessão indisponível` : ''}`
  }
  if (duplicate) {
    return `Nome repetido · ${flow.file} · ${contactText}${unavailable > 0 ? ` · ${unavailable} sessão indisponível` : ''}`
  }
  if (unavailable > 0) return `${unavailable} sessão indisponível · ${contactText}`
  return contactText
}

export function FlowsList({
  flows,
  errors,
  selectedFlowId,
  loading,
  loadError,
  catalogLoading,
  notice,
  onBack,
  onRefresh,
  onRetry,
  onNew,
  onAi,
  onOpen,
  onEdit,
  onInstructions,
  onMore,
}: FlowsListProps) {
  const nameCounts = new Map<string, number>()
  for (const flow of flows) {
    const key = flow.name.trim().toLocaleLowerCase()
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Fluxos</h1>
          <span>{loading ? 'Atualizando…' : catalogLoading ? 'Atualizado agora · catálogo carregando' : 'Atualizado agora'}</span>
        </div>
        <button type="button" className="mgmt-header-action" aria-label="Atualizar fluxos" onClick={onRefresh} disabled={loading}>
          <RefreshIcon size={20} />
        </button>
      </header>

      <main className="mgmt-main">
        {notice !== null ? <div className="mgmt-notice mgmt-notice-success" role="status">{notice}</div> : null}
        {loadError !== null ? (
          <div className="mgmt-state-card" role="alert">
            <b>Não foi possível atualizar os fluxos</b>
            <span>{loadError}</span>
            <button type="button" className="mgmt-link" onClick={onRetry}>Tentar de novo</button>
          </div>
        ) : null}
        {loading && flows.length === 0 && loadError === null ? (
          <div className="mgmt-state-card" role="status">
            <b>Carregando fluxos...</b>
            <span>{catalogLoading ? 'Catálogo de sessões carregando' : 'Preparando o gerenciamento'}</span>
          </div>
        ) : null}
        {!loading && flows.length === 0 ? (
          <div className="mgmt-state-card">
            <b>Nenhum fluxo ainda</b>
            <span>Crie o primeiro, à mão ou com IA</span>
            <button type="button" className="mgmt-link" onClick={onNew}>+ Novo fluxo</button>
          </div>
        ) : null}

        {flows.map((flow) => {
          const selected = flow.id === selectedFlowId
          const duplicate = (nameCounts.get(flow.name.trim().toLocaleLowerCase()) ?? 0) > 1
          const unavailable = unavailableCount(flow)
          if (selected) {
            return (
              <section className="mgmt-flow-card" key={flow.id}>
                <div className="mgmt-flow-card-head">
                  <b>{flow.name}</b>
                  <span className="mgmt-selected">● selecionado</span>
                </div>
                <span className={`mgmt-flow-sub${unavailable > 0 ? ' mgmt-warning' : ''}`}>
                  {flowSubtitle(flow, selected, duplicate)}
                </span>
                <div className="mgmt-flow-actions">
                  <button type="button" className="mgmt-btn mgmt-btn-primary" onClick={() => onOpen(flow.id)}>Abrir</button>
                  <button type="button" className="mgmt-btn mgmt-btn-outline" onClick={() => onEdit(flow.id)}>Editar</button>
                  <button type="button" className="mgmt-btn mgmt-btn-outline" onClick={() => onInstructions(flow.id)}>Instruções</button>
                  <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-icon" aria-label={`Mais ações para ${flow.name}`} onClick={() => onMore(flow)}>⋯</button>
                </div>
              </section>
            )
          }
          return (
            <button type="button" className="mgmt-flow-card mgmt-flow-card-button" key={flow.id} onClick={() => onMore(flow)}>
              <span className="mgmt-flow-card-content">
                <b>{flow.name}</b>
                <span className={`mgmt-flow-sub${unavailable > 0 ? ' mgmt-warning' : ''}`}>
                  {flowSubtitle(flow, selected, duplicate)}
                </span>
              </span>
              <span className="mgmt-flow-ellipsis" aria-hidden="true">⋯</span>
            </button>
          )
        })}

        {errors.length > 0 ? (
          <>
            <span className="mgmt-section-label">ARQUIVOS COM ERRO · corrigir no DSH Web</span>
            {errors.map((error, index) => {
              const view = flowFileErrorView(error)
              return (
                <article className="mgmt-error-file" key={`${view.file}-${index}`}>
                  <b>{view.file}</b>
                  <span>{view.message}</span>
                </article>
              )
            })}
            <a className="mgmt-link mgmt-link-center" href="/">Abrir DSH Web ↗</a>
          </>
        ) : null}
      </main>

      <footer className="mgmt-footer">
        <div className="mgmt-footer-row">
          <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={onAi}>✦ Criar com IA</button>
          <button type="button" className="mgmt-btn mgmt-btn-primary mgmt-btn-grow" onClick={onNew}>+ Novo fluxo</button>
        </div>
      </footer>
    </div>
  )
}
