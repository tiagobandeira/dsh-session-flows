import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

import { flowInitial } from '../format'
import { BellIcon, BellOffIcon } from '../icons'
import type { Flow, PushCategories, PushCategory } from '../types'
import { DEFAULT_PUSH_CATEGORIES, type PushController } from '../usePush'

interface PushSettingsScreenProps {
  push: PushController
  flows: Flow[]
  selectedFlowId: string | null
  onClose: () => void
}

interface SwitchProps {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (next: boolean) => void
}

function PushSwitch({ checked, disabled = false, label, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`push-toggle${checked ? ' is-on' : ''}`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span aria-hidden="true" />
    </button>
  )
}

function MasterCard({ push }: { push: PushController }) {
  const active = push.status === 'active'
  const activating = push.busy === 'enable'
  const unavailable = push.status === 'unavailable' || push.status === 'blocked' || push.status === 'error'
  const subtitle = activating
    ? 'Aguardando sua resposta'
    : active
      ? 'Ativas neste aparelho'
      : unavailable
        ? 'Não estão ativas'
        : 'Desligadas · toque para ativar'
  const title = activating ? 'Ativando…' : 'Notificações neste aparelho'
  return (
    <section className={`push-card push-master${activating ? ' is-activating' : ''}`}>
      <div className="push-master-copy">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {activating ? (
        <span className="push-spinner" aria-label="Ativando" />
      ) : (
        <PushSwitch
          checked={active}
          disabled={push.loading || push.busy !== null || unavailable}
          label={active ? 'Desligar notificações neste aparelho' : 'Ativar notificações neste aparelho'}
          onChange={(next) => { void (next ? push.enable() : push.disable()) }}
        />
      )}
    </section>
  )
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="push-section-label">{children}</h2>
}

function PriorityCard({
  badge,
  title,
  description,
  checked,
  disabled,
  warning,
  onChange,
}: {
  badge: 'DSH' | 'PLUGIN'
  title: string
  description: string
  checked: boolean
  disabled: boolean
  warning: ReactNode
  onChange: (next: boolean) => void
}) {
  return (
    <>
      <section className="push-card push-category-card">
        <div className="push-category-copy">
          <span className={`push-badge push-badge-${badge.toLowerCase()}`}>{badge}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <PushSwitch checked={checked} disabled={disabled} label={title} onChange={onChange} />
      </section>
      {checked || disabled ? null : <p className="push-warning">{warning}</p>}
    </>
  )
}

function StatusRow({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean
  disabled: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="push-status-row">
      <div className="push-status-copy">
        <h3>Respostas de contatos</h3>
        <p>Quando termina uma resposta que você não viu</p>
      </div>
      <PushSwitch
        checked={checked}
        disabled={disabled}
        label="Respostas de contatos"
        onChange={onChange}
      />
    </div>
  )
}

function PushCategories({ push, disabled }: { push: PushController; disabled: boolean }) {
  const categories: PushCategories = push.device?.categories ?? DEFAULT_PUSH_CATEGORIES
  const controlsDisabled = disabled || push.busy !== null
  return (
    <>
      <SectionLabel>PRIORIDADE · costumam travar o trabalho</SectionLabel>
      <PriorityCard
        badge="DSH"
        title="Permissões do DSH"
        description="Quando uma ferramenta do DSH precisa da sua permissão para continuar."
        checked={categories.dshPermission}
        disabled={controlsDisabled}
        warning="Um agente pode ficar parado esperando sua permissão sem que o celular avise."
        onChange={(next) => push.setCategory('dshPermission', next)}
      />
      <PriorityCard
        badge="PLUGIN"
        title="Autorizações do Session flows"
        description="Quando um agente pede para agir por meio de outro contato."
        checked={categories.pluginAuthorization}
        disabled={controlsDisabled}
        warning="Uma autorização de ação entre agentes pode ficar esperando você sem aviso."
        onChange={(next) => push.setCategory('pluginAuthorization', next)}
      />
      <SectionLabel>STATUS</SectionLabel>
      <StatusRow
        checked={categories.reply}
        disabled={controlsDisabled}
        onChange={(next) => push.setCategory('reply', next)}
      />
    </>
  )
}

function FlowRow({
  flow,
  muted,
  disabled,
  onChange,
}: {
  flow: Flow
  muted: boolean
  disabled: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="push-flow-row">
      <span className="flow-avatar push-flow-avatar">{flowInitial(flow.name)}</span>
      <div className="push-flow-copy">
        <b>{flow.name}</b>
        <span className={muted ? 'push-flow-muted' : 'push-flow-on'}>
          {muted ? (
            <>
              <BellOffIcon size={15} />
              Silenciado
            </>
          ) : 'Avisos ligados'}
        </span>
      </div>
      <PushSwitch
        checked={!muted}
        disabled={disabled}
        label={`Notificações de ${flow.name}`}
        onChange={(next) => onChange(!next)}
      />
    </div>
  )
}

function FlowSection({
  push,
  flows,
  disabled,
  sectionRef,
}: {
  push: PushController
  flows: Flow[]
  disabled: boolean
  sectionRef: RefObject<HTMLElement>
}) {
  const muted = new Set(push.device?.mutedFlowIds ?? [])
  return (
    <section className="push-flow-section" ref={sectionRef}>
      <h2>Fluxos</h2>
      <p className="push-soft-copy">Silenciar desliga também as permissões e autorizações daquele fluxo.</p>
      {flows.length === 0 ? (
        <div className="push-card push-empty">
          <b>Nenhum fluxo ainda</b>
          <p>Os fluxos que você criar aparecem aqui.</p>
        </div>
      ) : (
        <div className="push-flow-list">
          {flows.map(flow => (
            <FlowRow
              key={flow.id}
              flow={flow}
              muted={muted.has(flow.id)}
              disabled={disabled || push.busy !== null}
              onChange={(mutedNext) => { void push.setFlowMuted(flow.id, mutedNext) }}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function TestSection({ push }: { push: PushController }) {
  const sending = push.testState === 'sending'
  return (
    <section className="push-test-section">
      <button
        type="button"
        className="push-test-button"
        disabled={sending || push.busy !== null}
        onClick={() => { void push.sendTest() }}
      >
        {sending ? (
          <>
            <span className="push-spinner is-small" aria-hidden="true" />
            Enviando…
          </>
        ) : 'Enviar notificação de teste'}
      </button>
      {push.testState === 'sent' ? (
        <p className="push-test-result is-success" role="status">✓ Enviada. Deve aparecer em instantes.</p>
      ) : null}
      {push.testState === 'failed' ? (
        <p className="push-test-result is-failure" role="alert">
          O teste falhou.
          <button type="button" className="push-inline-link" onClick={() => { void push.sendTest() }}>Tentar de novo</button>
        </p>
      ) : null}
    </section>
  )
}

function IosGuidance() {
  return (
    <section className="push-card push-guidance">
      <h2>No iPhone, instale primeiro</h2>
      <p>Precisa de iOS 16.4 ou mais novo.</p>
      <ol>
        <li>Toque em Compartilhar no Safari.</li>
        <li>Escolha “Adicionar à Tela de Início”.</li>
        <li>Abra pelo novo ícone e volte aqui.</li>
        <li>Toque em ativar e permita.</li>
      </ol>
      <p>Enquanto não estiver instalado, o botão de ativar não aparece.</p>
    </section>
  )
}

function PushOnboarding({
  push,
  flow,
  onChooseFlows,
}: {
  push: PushController
  flow: Flow
  onChooseFlows: () => void
}) {
  const muted = (push.device?.mutedFlowIds ?? []).includes(flow.id)
  return (
    <div className="push-onboarding-layer">
      <button type="button" className="push-onboarding-backdrop" aria-label="Fechar" onClick={push.dismissOnboarding} />
      <section className="push-onboarding-panel" role="dialog" aria-modal="true" aria-labelledby="push-onboarding-title">
        <h2 id="push-onboarding-title">Notificações ativadas</h2>
        <p>
          Você receberá permissões, autorizações e respostas concluídas. Pode silenciar fluxos específicos
          sem desligar os avisos do aparelho.
        </p>
        <FlowRow
          flow={flow}
          muted={muted}
          disabled={false}
          onChange={(next) => { void push.setFlowMuted(flow.id, next) }}
        />
        <button type="button" className="button-primary push-onboarding-primary" onClick={onChooseFlows}>
          Escolher fluxos
        </button>
        <button type="button" className="push-inline-link push-onboarding-later" onClick={push.dismissOnboarding}>
          Agora não
        </button>
      </section>
    </div>
  )
}

export function PushSettingsScreen({ push, flows, selectedFlowId, onClose }: PushSettingsScreenProps) {
  const flowsRef = useRef<HTMLElement>(null)
  const active = push.status === 'active'
  const onboardingFlow = flows.find(flow => flow.id === selectedFlowId) ?? flows[0]
  const onboardingVisible = active && push.onboardingOpen && onboardingFlow !== undefined

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (onboardingVisible) push.dismissOnboarding()
      else onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onboardingVisible, onClose, push])

  function chooseFlows() {
    push.dismissOnboarding()
    window.requestAnimationFrame(() => {
      flowsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <div className="push-screen">
      <header className="push-screen-header">
        <button type="button" className="push-back" aria-label="Voltar" onClick={onClose}>‹</button>
        <div>
          <h1>Notificações</h1>
          <p>Para quando você não está no PC</p>
        </div>
      </header>

      <main className="push-screen-body">
        {push.actionError === null ? null : (
          <p className="push-error-banner" role="alert">{push.actionError}</p>
        )}

        {push.loading ? (
          <>
            <MasterCard push={push} />
            <p className="push-loading">Carregando…</p>
          </>
        ) : push.busy === 'enable' ? (
          <>
            <MasterCard push={push} />
            <p className="push-loading">Ainda não está ativo.</p>
          </>
        ) : push.status === 'unavailable' && push.reason === 'ios-install' ? (
          <IosGuidance />
        ) : push.status === 'unavailable' ? (
          <>
            <MasterCard push={push} />
            <section className="push-card push-guidance">
              {push.reason === 'insecure' ? (
                <>
                  <h2>Este endereço não usa HTTPS</h2>
                  <p>Notificações exigem HTTPS. O app continua funcionando no navegador, só sem push.</p>
                </>
              ) : (
                <>
                  <h2>Notificações não disponíveis neste navegador</h2>
                  <p>Use um navegador atualizado com suporte a Web Push para ativar os avisos neste aparelho.</p>
                </>
              )}
            </section>
          </>
        ) : push.status === 'blocked' ? (
          <>
            <MasterCard push={push} />
            <section className="push-card push-guidance">
              <h2>Permissão bloqueada</h2>
              <p>
                No Chrome: toque no ícone ao lado do endereço → Permissões → Notificações → Permitir.
                Confira também as notificações do Chrome no Android.
              </p>
              <button
                type="button"
                className="push-outline-button"
                disabled={push.refreshing}
                onClick={() => { void push.refresh() }}
              >
                {push.refreshing ? 'Verificando…' : 'Já liberei, verificar'}
              </button>
            </section>
          </>
        ) : push.status === 'error' ? (
          <>
            <MasterCard push={push} />
            <section className="push-card push-guidance">
              <h2>Não foi possível ativar</h2>
              <p>O DSH no seu PC não respondeu.</p>
              <button
                type="button"
                className="push-outline-button"
                disabled={push.refreshing}
                onClick={() => { void push.refresh() }}
              >
                {push.refreshing ? 'Verificando…' : 'Tentar de novo'}
              </button>
            </section>
          </>
        ) : (
          <>
            <MasterCard push={push} />
            {active ? null : (
              <p className="push-soft-copy push-permission-hint">
                {push.permission === 'default'
                  ? 'O sistema vai pedir sua permissão.'
                  : 'Ative as notificações para receber avisos neste aparelho.'}
              </p>
            )}
            <PushCategories push={push} disabled={!active} />
            <FlowSection
              push={push}
              flows={flows}
              disabled={!active}
              sectionRef={flowsRef}
            />
            {active ? null : (
              <p className="push-card push-off-note">
                Com as notificações desligadas, o silenciamento não está em vigor. Vale quando religar.
              </p>
            )}
            {active ? <TestSection push={push} /> : null}
            <p className="push-privacy">
              O aviso mostra só o tipo, o contato e o fluxo. Conversas e argumentos de ferramentas ficam no app.
            </p>
          </>
        )}
      </main>

      {onboardingVisible && onboardingFlow !== undefined ? (
        <PushOnboarding push={push} flow={onboardingFlow} onChooseFlows={chooseFlows} />
      ) : null}
    </div>
  )
}
