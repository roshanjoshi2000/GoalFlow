import { initialiseOfflineDatabase } from './offline/initialiseOffline'

initialiseOfflineDatabase()

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.info('GoalFlow service worker registered', registration.scope)
      })
      .catch(error => {
        console.error('Service worker registration failed', error)
      })
  })
}

