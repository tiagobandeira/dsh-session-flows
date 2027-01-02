import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ApiError,
  createDshSession,
  deleteFlow,
  fetchCatalog,
  fetchFlows,
  isAuthError,
  saveExploreModel,
  saveFlowDefinition,
} from '../api'
import { modelInputFromFlowDraft, modelSaveErrorText } from '../explore/helpers'
import type { Catalog, Flow, FlowFileError, GeneratedFlow } from '../types'
import { AiCreate } from './AiCreate'
import { ContactEditor } from './ContactEditor'
import {
  DeleteFlowSheet,
  DiscardSheet,
  FlowEditorMoreSheet,
  ManagementGate,
  MoreFlowSheet,
  ReuseContactSheet,
} from './Dialogs'
import { FlowEditor } from './FlowEditor'
import { FlowsList } from './FlowsList'
import { InstructionsEditor } from './InstructionsEditor'
import { NewSession } from './NewSession'
import { SessionPicker } from './SessionPicker'
import {
  buildCatalogLookup,
  contactCopyCandidates,
  draftFromFlow,
  draftFromGeneratedFlow,
  draftSessionIds,
  draftSignature,
  draftToAgents,
  emptyDraft,
  flowSaveErrorText,
  newContactDraft,
  validateDraft,
} from './draft'
import type { CatalogLookup, ContactDraft, FlowDraft } from './types'

export type FlowManagementStart =
  | { kind: 'list' }
  | { kind: 'new' }
  | { kind: 'edit'; flowId: string }
  | { kind: 'instructions'; flowId: string }
  | { kind: 'new-contact'; flowId: string }
  | { kind: 'base'; flow: GeneratedFlow; notice?: string }

type Screen =
  | { kind: 'list' }
  | { kind: 'edit' }
  | { kind: 'contact'; contactKey: string }
  | { kind: 'sessions'; contactKey: string }
  | { kind: 'new-session'; contactKey: string; returnTo: 'contact' | 'sessions' }
  | { kind: 'instructions'; mode: 'draft' | 'server'; flowId: string | null }
  | { kind: 'ai'; origin: 'list' | 'edit' }

interface FlowManagementProps {
  selectedFlowId: string | null
  initial?: FlowManagementStart
  onClose: () => void
  onOpenFlow: (flowId: string) => void
  onDataChanged: () => void
  onAuthExpired: () => void
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === 'network') return 'Não foi possível falar com o Harness.'
    if (error.status !== undefined) return `O servidor respondeu com um erro (HTTP ${error.status}).`
  }
  return 'Não foi possível carregar os fluxos.'
}

export function FlowManagement({
  selectedFlowId,
  initial,
  onClose,
  onOpenFlow,
  onDataChanged,
  onAuthExpired,
}: FlowManagementProps) {
  const start = initial ?? { kind: 'list' as const }
  const [screen, setScreen] = useState<Screen>({ kind: 'list' })
  const [flows, setFlows] = useState<Flow[]>([])
  const [errors, setErrors] = useState<FlowFileError[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState(false)
  const [blocked, setBlocked] = useState<'auth' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [draft, setDraft] = useState<FlowDraft>(emptyDraft)
  const [editingFlowId, setEditingFlowId] = useState<string | null>(null)
  const [baselineSignature, setBaselineSignature] = useState(() => draftSignature(emptyDraft()))
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [editorNotice, setEditorNotice] = useState<string | null>(null)
  const [contactNotice, setContactNotice] = useState<string | null>(null)
  const [flowRemoved, setFlowRemoved] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Flow | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [moreTarget, setMoreTarget] = useState<Flow | null>(null)
  const [reuseOpen, setReuseOpen] = useState(false)
  const [discardConfirm, setDiscardConfirm] = useState(false)
  const [editorMoreOpen, setEditorMoreOpen] = useState(false)
  const [savingModel, setSavingModel] = useState(false)
  const [modelError, setModelError] = useState<string | null>(null)
  const initialAppliedRef = useRef(false)

  const catalogLookup = useMemo<CatalogLookup>(() => buildCatalogLookup(catalog), [catalog])
  const catalogReady = catalog !== null && !catalogError
  const validation = useMemo(
    () => validateDraft(draft, catalogLookup, catalogReady),
    [draft, catalogLookup, catalogReady],
  )
  const dirty = useMemo(() => draftSignature(draft) !== baselineSignature, [draft, baselineSignature])
  const editingFlow = editingFlowId === null ? undefined : flows.find(flow => flow.id === editingFlowId)
  const contact = screen.kind === 'contact' || screen.kind === 'sessions' || screen.kind === 'new-session'
    ? draft.contacts.find(item => item.key === screen.contactKey)
    : undefined
  const usedByOtherContacts = useMemo(() => {
    const map = new Map<string, string>()
    if (contact === undefined) return map
    for (const item of draft.contacts) {
      if (item.key === contact.key) continue
      for (const session of item.sessions) {
        map.set(session.session, item.name.trim() || 'outro contato')
      }
    }
    return map
  }, [contact, draft.contacts])
  const reuseCandidates = useMemo(
    () => contactCopyCandidates(flows, editingFlowId, draftSessionIds(draft)),
    [flows, editingFlowId, draft],
  )

  async function loadFlows(showLoading = true): Promise<boolean> {
    if (showLoading) setLoading(true)
    setLoadError(null)
    try {
      const payload = await fetchFlows()
      setFlows(payload.flows)
      setErrors(payload.errors)
      return true
    } catch (caught) {
      if (isAuthError(caught)) {
        setBlocked('auth')
        return false
      }
      setLoadError(errorMessage(caught))
      return false
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  async function refreshFlowsQuiet() {
    try {
      const payload = await fetchFlows()
      setFlows(payload.flows)
      setErrors(payload.errors)
      setLoadError(null)
    } catch (caught) {
      if (isAuthError(caught)) setBlocked('auth')
    }
  }

  async function loadCatalog() {
    setCatalogLoading(true)
    setCatalogError(false)
    try {
      const payload = await fetchCatalog()
      setCatalog(payload.catalog)
      setCatalogError(payload.catalogError)
    } catch (caught) {
      if (isAuthError(caught)) {
        setBlocked('auth')
        return
      }
      setCatalogError(true)
    } finally {
      setCatalogLoading(false)
    }
  }

  async function refreshAll() {
    setNotice(null)
    await Promise.all([loadFlows(true), loadCatalog()])
  }

  useEffect(() => {
    void Promise.all([loadFlows(true), loadCatalog()])
    // The management screen loads its own snapshot; the live PWA refreshes separately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (initialAppliedRef.current || loading || blocked !== null || loadError !== null) return
    initialAppliedRef.current = true
    if (start.kind === 'list') return
    if (start.kind === 'new') {
      startNew()
      return
    }
    if (start.kind === 'base') {
      const next = draftFromGeneratedFlow(start.flow)
      setDraft(next)
      setEditingFlowId(null)
      setBaselineSignature(draftSignature(emptyDraft()))
      resetEditor()
      setShowErrors(false)
      setEditorNotice(start.notice ?? 'Fluxo criado a partir de um modelo. Revise e salve.')
      setScreen({ kind: 'edit' })
      return
    }
    const flow = flows.find(item => item.id === start.flowId)
    if (flow === undefined) {
      setNotice('O fluxo não está mais disponível.')
      return
    }
    if (start.kind === 'edit') startEdit(flow)
    else if (start.kind === 'instructions') openServerInstructions(flow)
    else startNewContact(flow)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, blocked, loadError, flows, start])

  useEffect(() => {
    if (screen.kind === 'contact' || screen.kind === 'sessions' || screen.kind === 'new-session') {
      if (!draft.contacts.some(item => item.key === screen.contactKey)) setScreen({ kind: 'edit' })
    }
  }, [screen, draft.contacts])

  function resetEditor() {
    setShowErrors(false)
    setSaveError(null)
    setEditorNotice(null)
    setContactNotice(null)
    setFlowRemoved(false)
  }

  function startNew() {
    const next = emptyDraft()
    setDraft(next)
    setEditingFlowId(null)
    setBaselineSignature(draftSignature(next))
    resetEditor()
    setEditorMoreOpen(false)
    setScreen({ kind: 'edit' })
  }

  function startEdit(flow: Flow) {
    const next = draftFromFlow(flow)
    setDraft(next)
    setEditingFlowId(flow.id)
    setBaselineSignature(draftSignature(next))
    resetEditor()
    setEditorMoreOpen(false)
    setScreen({ kind: 'edit' })
  }

  function startNewContact(flow: Flow) {
    const base = draftFromFlow(flow)
    const added = newContactDraft()
    setDraft({ ...base, contacts: [...base.contacts, added] })
    setEditingFlowId(flow.id)
    setBaselineSignature(draftSignature(base))
    resetEditor()
    setScreen({ kind: 'contact', contactKey: added.key })
  }

  function openServerInstructions(flow: Flow) {
    setScreen({ kind: 'instructions', mode: 'server', flowId: flow.id })
  }

  function handleOpenFlow(flowId: string) {
    setMoreTarget(null)
    onOpenFlow(flowId)
  }

  function handleEditorBack() {
    if (saving) return
    if (dirty) {
      setDiscardConfirm(true)
      return
    }
    leaveEditor()
  }

  function leaveEditor() {
    setDiscardConfirm(false)
    setDraft(emptyDraft())
    setEditingFlowId(null)
    setBaselineSignature(draftSignature(emptyDraft()))
    resetEditor()
    setEditorMoreOpen(false)
    setModelError(null)
    setScreen({ kind: 'list' })
  }

  async function saveAsModel() {
    if (savingModel) return
    setSavingModel(true)
    setModelError(null)
    try {
      await saveExploreModel(modelInputFromFlowDraft(draft))
      setEditorMoreOpen(false)
      setEditorNotice('Modelo salvo em Explorar → Meus modelos.')
    } catch (caught) {
      if (isAuthError(caught)) {
        setEditorMoreOpen(false)
        setBlocked('auth')
        return
      }
      setModelError(modelSaveErrorText(caught))
    } finally {
      setSavingModel(false)
    }
  }

  function updateContact(key: string, patch: Partial<ContactDraft>) {
    setDraft(current => ({
      ...current,
      contacts: current.contacts.map(item => (item.key === key ? { ...item, ...patch } : item)),
    }))
  }

  function updateAlias(key: string, sessionId: string, value: string) {
    setDraft(current => ({
      ...current,
      contacts: current.contacts.map(item => (
        item.key === key
          ? {
            ...item,
            sessions: item.sessions.map(session => (
              session.session === sessionId ? { ...session, label: value } : session
            )),
          }
          : item
      )),
    }))
  }

  function removeSession(key: string, sessionId: string) {
    setDraft(current => ({
      ...current,
      contacts: current.contacts.map(item => (
        item.key === key
          ? { ...item, sessions: item.sessions.filter(session => session.session !== sessionId) }
          : item
      )),
    }))
  }

  function addContact() {
    const added = newContactDraft()
    setDraft(current => ({ ...current, contacts: [...current.contacts, added] }))
    setScreen({ kind: 'contact', contactKey: added.key })
  }

  function removeContact(key: string) {
    setDraft(current => ({
      ...current,
      contacts: current.contacts.filter(item => item.key !== key),
    }))
    setContactNotice(null)
    setScreen({ kind: 'edit' })
  }

  function addSessions(contactKey: string, additions: Array<{ workspace: string; session: string; label: string }>) {
    setDraft((current) => ({
      ...current,
      contacts: current.contacts.map((item) => {
        if (item.key !== contactKey) return item
        const existing = new Set(item.sessions.map(session => session.session))
        const next = additions
          .filter(addition => !existing.has(addition.session))
          .map(addition => ({ label: addition.label, workspace: addition.workspace, session: addition.session }))
        return { ...item, sessions: [...item.sessions, ...next] }
      }),
    }))
    setScreen({ kind: 'contact', contactKey })
  }

  async function saveFlow() {
    if (saving) return
    const checked = validateDraft(draft, catalogLookup, catalogReady)
    setShowErrors(true)
    setSaveError(null)
    setEditorNotice(null)
    if (checked.errorCount > 0) return
    setSaving(true)
    try {
      await saveFlowDefinition(editingFlowId, {
        name: draft.name,
        instructions: draft.instructions,
        agents: draftToAgents(draft),
      })
      setSaving(false)
      setFlowRemoved(false)
      setNotice('Fluxo salvo.')
      setShowErrors(false)
      setEditorNotice(null)
      setContactNotice(null)
      setScreen({ kind: 'list' })
      await refreshFlowsQuiet()
      onDataChanged()
    } catch (caught) {
      if (isAuthError(caught)) {
        setBlocked('auth')
        return
      }
      if (caught instanceof ApiError && caught.code === 'flow-not-found') {
        setFlowRemoved(true)
        return
      }
      setSaveError(flowSaveErrorText(caught))
    } finally {
      setSaving(false)
    }
  }

  async function createSessionForContact(
    contactKey: string,
    request: { title: string; workspaceId: string; presetId: string },
  ) {
    const target = draft.contacts.find(item => item.key === contactKey)
    const workspace = catalog?.workspaces.find(item => item.id === request.workspaceId)
    if (target === undefined || workspace === undefined) throw new ApiError('response')
    try {
      const created = await createDshSession(
        request.workspaceId,
        request.presetId === '' ? null : request.presetId,
        request.title,
      )
      const label = created.titleError === null
        ? (request.title.trim() || created.title || '')
        : ''
      setDraft((current) => ({
        ...current,
        contacts: current.contacts.map((item) => {
          if (item.key !== contactKey) return item
          if (item.sessions.some(session => session.session === created.sessionId)) return item
          return {
            ...item,
            sessions: [...item.sessions, {
              label,
              workspace: workspace.path,
              session: created.sessionId,
            }],
          }
        }),
      }))
      setContactNotice(created.titleError === null
        ? 'Sessão criada e vinculada.'
        : 'A sessão foi criada, mas o título não pôde ser aplicado no DSH.')
      void loadCatalog()
      setScreen({ kind: 'contact', contactKey })
    } catch (caught) {
      if (isAuthError(caught)) {
        setBlocked('auth')
        return
      }
      throw caught
    }
  }

  async function confirmDelete() {
    if (deleteTarget === null || deleteBusy) return
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      await deleteFlow(deleteTarget.id)
      setDeleteTarget(null)
      setNotice('Fluxo excluído.')
      if (screen.kind !== 'list') {
        setDraft(emptyDraft())
        setEditingFlowId(null)
        setBaselineSignature(draftSignature(emptyDraft()))
        setShowErrors(false)
        setSaveError(null)
        setEditorNotice(null)
        setContactNotice(null)
        setFlowRemoved(false)
        setScreen({ kind: 'list' })
      }
      await refreshFlowsQuiet()
      onDataChanged()
    } catch (caught) {
      if (isAuthError(caught)) {
        setDeleteTarget(null)
        setBlocked('auth')
        return
      }
      setDeleteError(caught instanceof ApiError && caught.code === 'flow-not-found'
        ? 'O fluxo já foi removido. Atualize a lista.'
        : 'Não foi possível excluir o fluxo. Tente novamente.')
      void refreshFlowsQuiet()
    } finally {
      setDeleteBusy(false)
    }
  }

  function pickReuse(candidate: { key: string; flowName: string; contact: ContactDraft }) {
    const copy = { ...candidate.contact, key: newContactDraft().key }
    setDraft(current => ({ ...current, contacts: [...current.contacts, copy] }))
    setReuseOpen(false)
    setScreen({ kind: 'edit' })
  }

  function applyGenerated(flow: GeneratedFlow) {
    if (screen.kind !== 'ai') return
    const next = draftFromGeneratedFlow(flow)
    setDraft(next)
    if (screen.origin === 'list') {
      setEditingFlowId(null)
      setBaselineSignature(draftSignature(emptyDraft()))
    }
    resetEditor()
    setEditorMoreOpen(false)
    setShowErrors(false)
    setEditorNotice('Fluxo sugerido pela IA aplicado. Revise e salve.')
    setScreen({ kind: 'edit' })
  }

  function leaveAi() {
    if (screen.kind !== 'ai') return
    setScreen({ kind: screen.origin === 'edit' ? 'edit' : 'list' })
  }

  function keepAi() {
    if (screen.kind !== 'ai') return
    if (screen.origin === 'edit') setScreen({ kind: 'edit' })
    else setScreen({ kind: 'list' })
  }

  if (blocked === 'auth') {
    return (
      <ManagementGate
        title="Sessão do DSH expirada"
        body={dirty ? 'O fluxo NÃO foi salvo' : 'Nada foi salvo. Pareie novamente para continuar.'}
        actionLabel="Parear de novo"
        onAction={onAuthExpired}
        onClose={onClose}
        onBackLabel="Voltar ao app"
      />
    )
  }

  if (flowRemoved) {
    return (
      <ManagementGate
        title="Fluxo removido em outro lugar"
        body="Não dá mais para salvar aqui"
        actionLabel="Voltar à lista"
        onAction={() => { setFlowRemoved(false); leaveEditor() }}
        onClose={onClose}
        onBackLabel="Voltar ao app"
      />
    )
  }

  let content: ReactNode
  if (screen.kind === 'list') {
    content = (
      <FlowsList
        flows={flows}
        errors={errors}
        selectedFlowId={selectedFlowId}
        loading={loading}
        loadError={loadError}
        catalogLoading={catalogLoading}
        notice={notice}
        onBack={onClose}
        onRefresh={() => { void refreshAll() }}
        onRetry={() => { void refreshAll() }}
        onNew={startNew}
        onAi={() => {
          setDraft(emptyDraft())
          setEditingFlowId(null)
          setBaselineSignature(draftSignature(emptyDraft()))
          resetEditor()
          setScreen({ kind: 'ai', origin: 'list' })
        }}
        onOpen={handleOpenFlow}
        onEdit={(flowId) => {
          const flow = flows.find(item => item.id === flowId)
          if (flow !== undefined) startEdit(flow)
        }}
        onInstructions={(flowId) => {
          const flow = flows.find(item => item.id === flowId)
          if (flow !== undefined) openServerInstructions(flow)
        }}
        onMore={setMoreTarget}
      />
    )
  } else if (screen.kind === 'edit') {
    content = (
      <FlowEditor
        draft={draft}
        editingFlowId={editingFlowId}
        flows={flows}
        catalog={catalogLookup}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        validation={validation}
        showErrors={showErrors}
        dirty={dirty}
        saving={saving}
        saveError={saveError}
        notice={editorNotice}
        onBack={handleEditorBack}
        onNameChange={(value) => setDraft(current => ({ ...current, name: value }))}
        onOpenInstructions={() => setScreen({ kind: 'instructions', mode: 'draft', flowId: editingFlowId })}
        onOpenContact={(contactKey) => setScreen({ kind: 'contact', contactKey })}
        onAddContact={addContact}
        onReuse={() => setReuseOpen(true)}
        onOpenAi={() => setScreen({ kind: 'ai', origin: 'edit' })}
        onDelete={() => {
          const flow = editingFlowId === null ? undefined : flows.find(item => item.id === editingFlowId)
          if (flow !== undefined) {
            setDeleteError(null)
            setDeleteTarget(flow)
          }
        }}
        onSave={() => { void saveFlow() }}
        onDiscard={handleEditorBack}
        onCatalogRetry={() => { void loadCatalog() }}
        onMore={() => {
          setModelError(null)
          setEditorMoreOpen(true)
        }}
      />
    )
  } else if (screen.kind === 'contact' || screen.kind === 'sessions' || screen.kind === 'new-session') {
    if (contact === undefined) {
      content = null
    } else if (screen.kind === 'contact') {
      content = (
        <ContactEditor
          contact={contact}
          flowName={editingFlow?.name ?? (draft.name.trim() || 'fluxo')}
          catalog={catalogLookup}
          catalogLoading={catalogLoading}
          catalogError={catalogError}
          notice={contactNotice}
          onChange={(patch) => updateContact(contact.key, patch)}
          onAliasChange={(sessionId, value) => updateAlias(contact.key, sessionId, value)}
          onRemoveSession={(sessionId) => removeSession(contact.key, sessionId)}
          onAddExisting={() => setScreen({ kind: 'sessions', contactKey: contact.key })}
          onCreateSession={() => setScreen({ kind: 'new-session', contactKey: contact.key, returnTo: 'contact' })}
          onRemoveContact={() => removeContact(contact.key)}
          onBack={() => setScreen({ kind: 'edit' })}
          onDone={() => setScreen({ kind: 'edit' })}
          onCatalogRetry={() => { void loadCatalog() }}
        />
      )
    } else if (screen.kind === 'sessions') {
      content = (
        <SessionPicker
          contact={contact}
          usedByOtherContacts={usedByOtherContacts}
          catalog={catalogLookup}
          catalogLoading={catalogLoading}
          catalogError={catalogError}
          onBack={() => setScreen({ kind: 'contact', contactKey: contact.key })}
          onRefresh={() => { void loadCatalog() }}
          onCatalogRetry={() => { void loadCatalog() }}
          onAdd={(additions) => addSessions(contact.key, additions)}
          onCreateSession={() => setScreen({ kind: 'new-session', contactKey: contact.key, returnTo: 'sessions' })}
        />
      )
    } else {
      content = (
        <NewSession
          contactName={contact.name}
          catalog={catalogLookup}
          catalogLoading={catalogLoading}
          catalogError={catalogError}
          onBack={() => setScreen({ kind: screen.returnTo, contactKey: contact.key })}
          onCreate={(request) => createSessionForContact(contact.key, request)}
        />
      )
    }
  } else if (screen.kind === 'instructions') {
    if (screen.mode === 'server') {
      const flow = screen.flowId === null ? undefined : flows.find(item => item.id === screen.flowId)
      if (flow === undefined) {
        content = (
          <ManagementGate
            title="Fluxo removido em outro lugar"
            body="Não dá mais para salvar aqui"
            actionLabel="Voltar à lista"
            onAction={() => setScreen({ kind: 'list' })}
            onClose={onClose}
            onBackLabel="Voltar ao app"
          />
        )
      } else {
        content = (
          <InstructionsEditor
            mode="server"
            flowId={flow.id}
            flowName={flow.name}
            serverValue={flow.instructions}
            onBack={() => setScreen({ kind: 'list' })}
            onSaveDraft={() => undefined}
            onServerSaved={(value) => {
              setFlows(current => current.map(item => (
                item.id === flow.id ? { ...item, instructions: value } : item
              )))
              setNotice('Instruções salvas.')
              onDataChanged()
            }}
            onAuthExpired={() => setBlocked('auth')}
          />
        )
      }
    } else {
      content = (
        <InstructionsEditor
          mode="draft"
          flowId={editingFlowId}
          flowName={draft.name.trim() || (editingFlow?.name ?? 'Fluxo sem nome')}
          serverValue={draft.instructions}
          onBack={() => setScreen({ kind: 'edit' })}
          onSaveDraft={(value) => {
            setDraft(current => ({ ...current, instructions: value }))
            setScreen({ kind: 'edit' })
          }}
          onServerSaved={() => undefined}
          onAuthExpired={() => setBlocked('auth')}
        />
      )
    }
  } else {
    content = (
      <AiCreate
        catalog={catalogLookup}
        catalogLoading={catalogLoading}
        catalogError={catalogError}
        hasUnsavedChanges={screen.origin === 'edit' && dirty}
        onBack={leaveAi}
        onApply={applyGenerated}
        onKeep={keepAi}
        onAuthExpired={() => setBlocked('auth')}
        onCatalogRetry={() => { void loadCatalog() }}
      />
    )
  }

  return (
    <>
      {content}
      {deleteTarget !== null ? (
        <DeleteFlowSheet
          flow={deleteTarget}
          selected={deleteTarget.id === selectedFlowId}
          busy={deleteBusy}
          error={deleteError}
          onClose={() => { if (!deleteBusy) setDeleteTarget(null) }}
          onConfirm={() => { void confirmDelete() }}
        />
      ) : null}
      {moreTarget !== null ? (
        <MoreFlowSheet
          flow={moreTarget}
          onOpen={() => handleOpenFlow(moreTarget.id)}
          onEdit={() => { setMoreTarget(null); startEdit(moreTarget) }}
          onInstructions={() => { setMoreTarget(null); openServerInstructions(moreTarget) }}
          onDelete={() => { setMoreTarget(null); setDeleteTarget(moreTarget); setDeleteError(null) }}
          onClose={() => setMoreTarget(null)}
        />
      ) : null}
      {editorMoreOpen ? (
        <FlowEditorMoreSheet
          name={draft.name.trim() || 'Fluxo sem nome'}
          canDelete={editingFlowId !== null}
          saving={savingModel}
          error={modelError}
          onSaveModel={() => { void saveAsModel() }}
          onDelete={() => {
            setEditorMoreOpen(false)
            const flow = editingFlowId === null ? undefined : flows.find(item => item.id === editingFlowId)
            if (flow !== undefined) {
              setDeleteError(null)
              setDeleteTarget(flow)
            }
          }}
          onClose={() => {
            if (savingModel) return
            setEditorMoreOpen(false)
            setModelError(null)
          }}
        />
      ) : null}
      {reuseOpen ? (
        <ReuseContactSheet
          candidates={reuseCandidates}
          onPick={pickReuse}
          onClose={() => setReuseOpen(false)}
        />
      ) : null}
      {discardConfirm ? (
        <DiscardSheet
          onContinue={() => setDiscardConfirm(false)}
          onDiscard={leaveEditor}
        />
      ) : null}
    </>
  )
}
