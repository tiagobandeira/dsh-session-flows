import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from '../icons'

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
  onInstall: () => void
  onClose: () => void
}

export function SettingsSheet({ installed, canInstall, onInstall, onClose }: SettingsSheetProps) {
  const secure = typeof window === 'undefined' || window.isSecureContext !== false
  return (
    <Sheet title="Configurações" onClose={onClose}>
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
          O pareamento é feito pelo Remote connection do DSH e fica salvo neste aparelho. O gerenciamento de
          fluxos, contatos e aprovações nativas continua no DSH Web.
        </p>
      </div>
      <div className="sheet-actions">
        <a className="button-outline sheet-button" href="/">Abrir no DSH ↗</a>
        <button type="button" className="button-secondary sheet-button" onClick={onClose}>Fechar</button>
      </div>
    </Sheet>
  )
}
