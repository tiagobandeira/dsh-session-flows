import { useEffect, useState } from 'react'
import { ApiError, isAuthError, saveFlowInstructions } from '../api'
import { instructionSaveErrorText } from './draft'

interface InstructionsEditorProps {
  mode: 'draft' | 'server'
  flowId: string | null
  flowName: string
  serverValue: string
  onBack: () => void
  onSaveDraft: (value: string) => void
  onServerSaved: (value: string) => void
  onAuthExpired: () => void
}

interface StoredDraft {
  value: string
  baseline: string
}

function storageKey(flowId: string): string {
  return `session-flows-pwa:instruction-draft:${flowId}`
}

function readStoredDraft(flowId: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(storageKey(flowId))
    if (raw === null) return null
    const parsed = JSON.parse(raw) as Partial<StoredDraft>
    if (typeof parsed.value !== 'string' || typeof parsed.baseline !== 'string') return null
    return { value: parsed.value, baseline: parsed.baseline }
  } catch {
    return null
  }
}

function clearStoredDraft(flowId: string) {
  try {
    window.localStorage.removeItem(storageKey(flowId))
  } catch {
    // The in-memory draft still works if storage is unavailable.
  }
}

function writeStoredDraft(flowId: string, draft: StoredDraft) {
  try {
    window.localStorage.setItem(storageKey(flowId), JSON.stringify(draft))
  } catch {
    // The in-memory draft still works if storage is unavailable.
  }
}

export function InstructionsEditor({
  mode,
  flowId,
  flowName,
  serverValue,
  onBack,
  onSaveDraft,
  onServerSaved,
  onAuthExpired,
}: InstructionsEditorProps) {
  const stored = mode === 'server' && flowId !== null ? readStoredDraft(flowId) : null
  const [value, setValue] = useState(stored?.value ?? serverValue)
  const [baseline, setBaseline] = useState(stored?.baseline ?? serverValue)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)

  const dirty = value !== baseline
  const tooLong = value.length > 100_000

  useEffect(() => {
    if (mode !== 'server' || flowId === null) return
    if (dirty) writeStoredDraft(flowId, { value, baseline })
    else clearStoredDraft(flowId)
  }, [baseline, dirty, flowId, mode, value])

  async function save(currentBaseline: string) {
    if (mode === 'draft') {
      onSaveDraft(value)
      return
    }
    if (flowId === null) return
    if (saving) return
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const saved = await saveFlowInstructions(flowId, value, currentBaseline)
      clearStoredDraft(flowId)
      setBaseline(saved.instructions)
      setValue(saved.instructions)
      setConflict(null)
      setNotice('Instruções salvas.')
      onServerSaved(saved.instructions)
    } catch (caught) {
      if (isAuthError(caught)) {
        onAuthExpired()
        return
      }
      if (caught instanceof ApiError && caught.code === 'flow-changed') {
        const payload = caught.payload as { currentInstructions?: unknown } | undefined
        setConflict(typeof payload?.currentInstructions === 'string' ? payload.currentInstructions : '')
        return
      }
      setError(instructionSaveErrorText(caught))
    } finally {
      setSaving(false)
    }
  }

  function discard() {
    if (mode === 'draft') {
      onBack()
      return
    }
    if (flowId !== null) clearStoredDraft(flowId)
    setValue(baseline)
    setConflict(null)
    setError(null)
    setNotice(null)
  }

  function useCurrent(current: string) {
    if (mode === 'server' && flowId !== null) clearStoredDraft(flowId)
    setValue(current)
    setBaseline(current)
    setConflict(null)
    setError(null)
    setNotice('Versão atual carregada.')
    if (mode === 'server') onServerSaved(current)
  }

  return (
    <div className="mgmt-screen">
      <header className="mgmt-header">
        <button type="button" className="mgmt-back" aria-label="Voltar" onClick={onBack}>‹</button>
        <div className="mgmt-heading">
          <h1>Instruções do fluxo</h1>
          {conflict === null ? <span>{flowName}</span> : null}
        </div>
      </header>

      {conflict !== null ? (
        <>
          <main className="mgmt-main">
            <div className="mgmt-info-box mgmt-warning-box">
              O arquivo mudou em outro lugar desde que você abriu. Nada foi sobrescrito.
            </div>
            <section className="mgmt-version-card">
              <span className="mgmt-version-label">VERSÃO ATUAL NO DSH</span>
              <p>{conflict.trim() === '' ? 'Vazio.' : conflict}</p>
            </section>
            <section className="mgmt-version-card">
              <span className="mgmt-version-label mgmt-accent">SUA VERSÃO · não salva</span>
              <p>{value.trim() === '' ? 'Vazio.' : value}</p>
            </section>
            <p className="mgmt-hint">Vale também para o fluxo inteiro: recarregar ou salvar o seu.</p>
          </main>
          <footer className="mgmt-footer">
            <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-full" onClick={() => useCurrent(conflict)}>
              Usar a versão atual (descarta a minha)
            </button>
            <button
              type="button"
              className="mgmt-btn mgmt-btn-primary mgmt-btn-full"
              disabled={saving}
              onClick={() => { void save(conflict) }}
            >
              {saving ? 'Salvando…' : 'Salvar a minha por cima'}
            </button>
          </footer>
        </>
      ) : (
        <>
          <main className="mgmt-main">
            <div className="mgmt-info-box mgmt-info-box-blue">
              Vale para <b>todos os contatos</b>. É somado ao prompt-base do DSH e ao do plugin, sem substituir.
            </div>
            {notice !== null ? <div className="mgmt-notice mgmt-notice-success" role="status">{notice}</div> : null}
            <label className="mgmt-field">
              <span className="mgmt-label">Regras compartilhadas (opcional)</span>
              <textarea
                className={`mgmt-textarea mgmt-textarea-tall${tooLong ? ' mgmt-input-error' : ''}`}
                value={value}
                rows={10}
                onChange={(event) => setValue(event.target.value)}
              />
              <span className={`mgmt-hint${tooLong ? ' mgmt-error-text' : ''}`}>
                {value.length.toLocaleString('pt-BR')} / 100.000 caracteres
              </span>
            </label>
            {error !== null ? <div className="mgmt-notice mgmt-notice-error" role="alert">{error}</div> : null}
            {dirty ? (
              <div className="mgmt-unsaved">
                ● {mode === 'server' ? 'Rascunho guardado neste aparelho, ainda não salvo no DSH' : 'Alterações serão salvas com o fluxo'}
              </div>
            ) : null}
          </main>
          <footer className="mgmt-footer">
            <div className="mgmt-footer-row">
              <button type="button" className="mgmt-btn mgmt-btn-outline mgmt-btn-grow" onClick={discard} disabled={saving}>
                Descartar
              </button>
              <button
                type="button"
                className="mgmt-btn mgmt-btn-primary mgmt-btn-grow"
                disabled={saving || tooLong}
                onClick={() => { void save(baseline) }}
              >
                {saving ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
          </footer>
        </>
      )}
    </div>
  )
}
