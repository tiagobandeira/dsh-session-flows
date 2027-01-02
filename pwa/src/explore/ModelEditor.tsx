import { useMemo, useState } from 'react'
import { ApiError, saveExploreModel } from '../api'
import { newId } from '../ids'
import { DiscardSheet } from '../management/Dialogs'
import { modelSaveErrorText } from './helpers'
import type { ExploreModel } from './types'

interface EditableAgent {
  key: string
  name: string
  role: string
  instructions: string
  sessionHint: string
}

interface EditableStage {
  key: string
  name: string
  owner: string
}

interface ModelEditorProps {
  model: ExploreModel
  onBack: () => void
  onSaved: (model: ExploreModel) => void
  onAuthExpired: () => void
}

function newAgent(): EditableAgent {
  return { key: `agent-${newId()}`, name: '', role: '', instructions: '', sessionHint: '' }
}

function newStage(): EditableStage {
  return { key: `stage-${newId()}`, name: '', owner: '' }
}

export function ModelEditor({ model, onBack, onSaved, onAuthExpired }: ModelEditorProps) {
  const [name, setName] = useState(model.name)
  const [story, setStory] = useState(model.story)
  const [result, setResult] = useState(model.result)
  const [instructions, setInstructions] = useState(model.instructions)
  const [agents, setAgents] = useState<EditableAgent[]>(() => model.agents.map((agent, index) => ({
    key: `agent-${model.id}-${index}`,
    ...agent,
  })))
  const [stages, setStages] = useState<EditableStage[]>(() => model.stages.map((stage, index) => ({
    key: `stage-${model.id}-${index}`,
    ...stage,
  })))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [discardConfirm, setDiscardConfirm] = useState(false)

  const dirty = useMemo(() => (
    name !== model.name
    || story !== model.story
    || result !== model.result
    || instructions !== model.instructions
    || JSON.stringify(agents.map(agent => ({
      name: agent.name,
      role: agent.role,
      instructions: agent.instructions,
      sessionHint: agent.sessionHint,
    }))) !== JSON.stringify(model.agents)
    || JSON.stringify(stages.map(stage => ({ name: stage.name, owner: stage.owner }))) !== JSON.stringify(model.stages)
  ), [name, story, result, instructions, agents, stages, model])

  const issues = useMemo(() => {
    const found: string[] = []
    if (name.trim() === '') found.push('Dê um nome ao modelo.')
    if (agents.length === 0) found.push('Adicione pelo menos um contato.')
    const seen = new Set<string>()
    let missingName = false
    let duplicate = false
    for (const agent of agents) {
      const trimmed = agent.name.trim()
      if (trimmed === '') {
        missingName = true
        continue
      }
      const folded = trimmed.toLocaleLowerCase()
      if (seen.has(folded)) duplicate = true
      seen.add(folded)
    }
    if (missingName) found.push('Dê nome a todos os contatos.')
    if (duplicate) found.push('Há contatos com o mesmo nome.')
    if (stages.some(stage => stage.name.trim() === '')) found.push('Dê nome a todas as etapas.')
    return found
  }, [name, agents, stages])

  async function save() {
    if (saving) return
    setShowErrors(true)
    setError(null)
    if (issues.length > 0) return
    setSaving(true)
    try {
      const saved = await saveExploreModel({
        id: model.id,
        name: name.trim(),
        tagline: model.tagline,
        story,
        result,
        instructions,
        agents: agents.map(agent => ({
          name: agent.name.trim(),
          role: agent.role.trim(),
          instructions: agent.instructions,
          sessionHint: agent.sessionHint.trim(),
        })),
        stages: stages.map(stage => ({
          name: stage.name.trim(),
          owner: stage.owner.trim(),
        })),
      })
      onSaved(saved)
    } catch (caught) {
      if (caught instanceof ApiError && caught.kind === 'auth') {
        onAuthExpired()
        return
      }
      setError(modelSaveErrorText(caught))
    } finally {
      setSaving(false)
    }
  }

  function back() {
    if (saving) return
    if (dirty) setDiscardConfirm(true)
    else onBack()
  }

  function updateAgent(key: string, patch: Partial<EditableAgent>) {
    setAgents(current => current.map(agent => (agent.key === key ? { ...agent, ...patch } : agent)))
  }

  function updateStage(key: string, patch: Partial<EditableStage>) {
    setStages(current => current.map(stage => (stage.key === key ? { ...stage, ...patch } : stage)))
  }

  return (
    <>
      <div className="mgmt-screen explore-detail">
        <header className="mgmt-header">
          <button type="button" className="mgmt-back" aria-label="Voltar" onClick={back} disabled={saving}>‹</button>
          <div className="mgmt-heading">
            <h1>Editar modelo</h1>
            <span>Meu modelo</span>
          </div>
        </header>

        <main className="mgmt-main">
          {showErrors && issues.length > 0 ? (
            <div className="mgmt-summary-error" role="alert">
              {issues.length === 1
                ? `${issues.length} ponto para corrigir. Nada foi perdido.`
                : `${issues.length} pontos para corrigir. Nada foi perdido.`}
              <ul>
                {issues.map(issue => <li key={issue}>{issue}</li>)}
              </ul>
            </div>
          ) : null}

          <label className="mgmt-field">
            <span className="mgmt-label">Nome do modelo (obrigatório)</span>
            <input
              className="mgmt-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={saving}
            />
          </label>

          <label className="mgmt-field">
            <span className="mgmt-label">História (opcional)</span>
            <textarea
              className="mgmt-textarea"
              value={story}
              onChange={(event) => setStory(event.target.value)}
              disabled={saving}
              placeholder="Para que serve este modelo e quando usar?"
            />
          </label>

          <label className="mgmt-field">
            <span className="mgmt-label">Resultado esperado (opcional)</span>
            <input
              className="mgmt-input"
              value={result}
              onChange={(event) => setResult(event.target.value)}
              disabled={saving}
            />
          </label>

          <label className="mgmt-field">
            <span className="mgmt-label">Instruções compartilhadas (opcional)</span>
            <textarea
              className="mgmt-textarea"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              disabled={saving}
            />
          </label>

          <div className="explore-editor-section-head">
            <h2 className="explore-section-title">Contatos · {agents.length}</h2>
            <button type="button" className="mgmt-link" onClick={() => setAgents(current => [...current, newAgent()])} disabled={saving}>
              + Contato
            </button>
          </div>
          {agents.map((agent, index) => (
            <section className="explore-editor-agent" key={agent.key}>
              <div className="explore-editor-agent-head">
                <span>Contato {index + 1}</span>
                <button
                  type="button"
                  className="explore-editor-remove"
                  onClick={() => setAgents(current => current.filter(item => item.key !== agent.key))}
                  disabled={saving}
                >
                  Remover
                </button>
              </div>
              <label className="mgmt-field">
                <span className="mgmt-label">Nome (obrigatório)</span>
                <input
                  className="mgmt-input"
                  value={agent.name}
                  onChange={(event) => updateAgent(agent.key, { name: event.target.value })}
                  disabled={saving}
                />
              </label>
              <label className="mgmt-field">
                <span className="mgmt-label">Papel</span>
                <input
                  className="mgmt-input"
                  value={agent.role}
                  onChange={(event) => updateAgent(agent.key, { role: event.target.value })}
                  disabled={saving}
                />
              </label>
              <label className="mgmt-field">
                <span className="mgmt-label">Sessão esperada</span>
                <input
                  className="mgmt-input"
                  value={agent.sessionHint}
                  onChange={(event) => updateAgent(agent.key, { sessionHint: event.target.value })}
                  disabled={saving}
                />
              </label>
              <label className="mgmt-field">
                <span className="mgmt-label">Persona / instruções</span>
                <textarea
                  className="mgmt-textarea"
                  value={agent.instructions}
                  onChange={(event) => updateAgent(agent.key, { instructions: event.target.value })}
                  disabled={saving}
                />
              </label>
            </section>
          ))}

          <div className="explore-editor-section-head">
            <h2 className="explore-section-title">Etapas · {stages.length}</h2>
            <button type="button" className="mgmt-link" onClick={() => setStages(current => [...current, newStage()])} disabled={saving}>
              + Etapa
            </button>
          </div>
          {stages.map((stage) => (
            <div className="explore-editor-stage" key={stage.key}>
              <input
                className="mgmt-input"
                value={stage.name}
                placeholder="Nome da etapa"
                onChange={(event) => updateStage(stage.key, { name: event.target.value })}
                disabled={saving}
                aria-label="Nome da etapa"
              />
              <input
                className="mgmt-input"
                value={stage.owner}
                placeholder="Responsável"
                onChange={(event) => updateStage(stage.key, { owner: event.target.value })}
                disabled={saving}
                aria-label="Responsável pela etapa"
              />
              <button
                type="button"
                className="explore-editor-remove"
                onClick={() => setStages(current => current.filter(item => item.key !== stage.key))}
                disabled={saving}
                aria-label="Remover etapa"
              >
                ×
              </button>
            </div>
          ))}

          {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
        </main>

        <footer className="mgmt-footer">
          <div className="mgmt-footer-row">
            <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={back} disabled={saving}>
              Descartar
            </button>
            <button
              type="button"
              className="mgmt-btn mgmt-btn-primary mgmt-btn-grow"
              onClick={() => { void save() }}
              disabled={saving}
            >
              {saving ? 'Salvando…' : 'Salvar modelo'}
            </button>
          </div>
        </footer>
      </div>
      {discardConfirm ? (
        <DiscardSheet
          onContinue={() => setDiscardConfirm(false)}
          onDiscard={() => {
            setDiscardConfirm(false)
            onBack()
          }}
        />
      ) : null}
    </>
  )
}
