import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './management.css'
import './explore.css'
import './notifications.css'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/session-flows-app/sw.js', { scope: '/session-flows-app/' }).catch(() => {
      // The app remains usable in the browser if registration is unavailable.
    })
  })
}

const root = document.getElementById('root')
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
