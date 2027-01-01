import type { ExploreSuggestion } from './types'

interface SuggestionDetailProps {
  suggestion: ExploreSuggestion
  busy: boolean
  error: string | null
  onBack: () => void
  onReview: () => void
  onUseBase: () => void
  onDiscard: () => void
}

export function SuggestionDetail({
  suggestion,
  busy,
  error,
  onBack,
  onReview,
  onUseBase,
  onDiscard,
}: SuggestionDetailProps) {
  return (
    <div className="mgmt-screen explore-detail">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack} disabled={busy}>‹</button>
        <div className="mgmt-heading">
          <h1>{suggestion.name}</h1>
          <span>Sugestão · nada foi salvo</span>
        </div>
      </header>

      <main className="mgmt-main explore-detail-main">
        {suggestion.evidence.trim() !== '' ? (
          <div className="explore-evidence-box">
            <span className="explore-evidence-label">POR QUE SUGERIMOS</span>
            <p>{suggestion.evidence}</p>
          </div>
        ) : null}

        <p className="explore-suggestion-description">{suggestion.description}</p>

        <h2 className="explore-section-title">Equipe e sessões reais</h2>
        <div className="explore-team-list">
          {suggestion.agents.map((agent, index) => (
            <div className="explore-team-card" key={`${agent.name}-${index}`}>
              <div className="explore-team-head">
                <b>{agent.name}</b>
                <span className="explore-session-name">
                  {agent.sessions.map(session => session.title || session.session).join(' · ')}
                </span>
              </div>
              {agent.role.trim() !== '' ? <p>{agent.role}</p> : null}
            </div>
          ))}
        </div>

        <div className="explore-instructions-box">
          <span className="explore-instructions-label">INSTRUÇÕES COMPARTILHADAS</span>
          <p>{suggestion.instructions.trim() === '' ? 'Sem instruções compartilhadas.' : suggestion.instructions}</p>
        </div>

        {suggestion.result.trim() !== '' ? (
          <div className="explore-result-box">
            <span className="explore-result-label">RESULTADO</span>
            <p>{suggestion.result}</p>
          </div>
        ) : null}

        {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
      </main>

      <footer className="mgmt-footer explore-detail-footer">
        <button
          type="button"
          className="mgmt-btn mgmt-btn-primary mgmt-btn-full"
          onClick={onReview}
          disabled={busy}
        >
          Revisar fluxo
        </button>
        <div className="explore-suggestion-actions">
          <button
            type="button"
            className="mgmt-btn mgmt-btn-outline mgmt-btn-grow"
            onClick={onUseBase}
            disabled={busy}
          >
            Usar como base
          </button>
          <button
            type="button"
            className="explore-discard"
            onClick={onDiscard}
            disabled={busy}
          >
            {busy ? 'Descartando…' : 'Descartar'}
          </button>
        </div>
      </footer>
    </div>
  )
}
