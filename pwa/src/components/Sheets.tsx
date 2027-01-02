import { useEffect, type ReactNode } from 'react'
import { BellIcon, BellOffIcon, ChevronRightIcon, CloseIcon } from '../icons'
import type { PushSummary } from '../usePush'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Sheet({ title, onClose, children }: SheetProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Fechar" onClick={onClose} />
      <section className="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div className="sheet-head">
          <h2 id="sheet-title">{title}</h2>
          <button type="button" className="sheet-close" aria-label="Fechar" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

interface SettingsSheetProps {
  installed: boolean
  canInstall: boolean
  pushSummary: PushSummary
  onInstall: () => void
  onOpenNotifications: () => void
  onClose: () => void
}

export function SettingsSheet({
  installed,
  canInstall,
  pushSummary,
  onInstall,
  onOpenNotifications,
  onClose,
}: SettingsSheetProps) {
  const secure = typeof window === 'undefined' || window.isSecureContext !== false
  return (
    <Sheet title="Configurações" onClose={onClose}>
      <button type="button" className="settings-notification-entry" onClick={onOpenNotifications}>
        <span className={`settings-notification-icon tone-${pushSummary.tone}`}>
          {pushSummary.icon === 'bell' ? <BellIcon size={22} /> : <BellOffIcon size={22} />}
        </span>
        <span className="settings-notification-copy">
          <b>Notificações</b>
          <span className={`settings-notification-status tone-${pushSummary.tone}`}>{pushSummary.label}</span>
          <span className="settings-notification-subtitle">Avisos para quando você não está no PC</span>
        </span>
        <span className="settings-notification-chevron"><ChevronRightIcon size={16} /></span>
      </button>
      <div className="settings-block">
        <span className="settings-label">Aplicativo</span>
        <p className="sheet-copy">
          {installed
            ? 'Este app está instalado e mantém a própria sessão do DSH.'
            : canInstall
              ? 'Instale o Session flows para abrir em janela própria.'
              : secure
                ? 'Use o menu do navegador para instalar o app.'
                : 'Este endereço está em HTTP. O app funciona no navegador, mas instalar e usar offline exige HTTPS.'}
        </p>
        {!installed && canInstall ? (
          <button type="button" className="button-primary sheet-button" onClick={onInstall}>Instalar aplicativo</button>
        ) : null}
      </div>
      <div className="settings-block">
        <span className="settings-label">Sessão e pareamento</span>
        <p className="sheet-copy">
          O pareamento é feito pelo Remote connection do DSH e fica salvo neste aparelho. As aprovações
          nativas continuam no DSH Web.
        </p>
      </div>
      <div className="sheet-actions">
        <a className="button-outline sheet-button" href="/">Abrir no DSH ↗</a>
        <button type="button" className="button-secondary sheet-button" onClick={onClose}>Fechar</button>
      </div>
    </Sheet>
  )
}
