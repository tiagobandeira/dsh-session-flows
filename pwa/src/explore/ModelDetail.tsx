import type { ExploreModel } from './types'

interface ModelDetailProps {
  model: ExploreModel
  onBack: () => void
  onUseBase: () => void
}

export function ModelDetail({ model, onBack, onUseBase }: ModelDetailProps) {
  const story = model.story.trim() !== ''
    ? model.story
    : model.source === 'user'
      ? 'Modelo salvo a partir de um fluxo. Use como base e escolha as conversas.'
      : model.tagline

  return (
    <div className="mgmt-screen explore-detail">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>{model.name}</h1>
          <span>{model.source === 'default' ? 'Modelo padrão' : 'Meu modelo'}</span>
        </div>
      </header>

      <main className="mgmt-main explore-detail-main">
        <p className="explore-story">{story}</p>

        <h2 className="explore-section-title">A equipe</h2>
        <div className="explore-team-list">
          {model.agents.map((agent, index) => (
            <div className="explore-team-card" key={`${agent.name}-${index}`}>
              <div className="explore-team-head">
                <b>{agent.name}</b>
                {agent.sessionHint.trim() !== '' ? <span className="explore-hint">{agent.sessionHint}</span> : null}
              </div>
              {agent.role.trim() !== '' ? <p>{agent.role}</p> : null}
            </div>
          ))}
        </div>

        {model.stages.length > 0 ? (
          <>
            <h2 className="explore-section-title">Etapas</h2>
            <div className="explore-stage-list">
              {model.stages.map((stage, index) => (
                <div className="explore-stage-row" key={`${stage.name}-${index}`}>
                  <span className="explore-stage-number">{index + 1}</span>
                  <span className="explore-stage-copy">
                    <b>{stage.name}</b>
                    {stage.owner.trim() !== '' ? <span> · {stage.owner}</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {model.result.trim() !== '' ? (
          <div className="explore-result-box">
            <span className="explore-result-label">RESULTADO</span>
            <p>{model.result}</p>
          </div>
        ) : null}

        <p className="explore-note">As instruções do fluxo valem para todos. Os agentes conversam pelo próprio fluxo.</p>
      </main>

      <footer className="mgmt-footer explore-detail-footer">
        <button type="button" className="mgmt-btn mgmt-btn-primary mgmt-btn-full" onClick={onUseBase}>
          Usar como base
        </button>
        <p className="explore-footer-hint">Cria um fluxo novo. Você escolhe as sessões.</p>
      </footer>
    </div>
  )
}
