import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applyTheme } from './theme'
import { toDateKey } from './services/dates'

// Antes de pintar, para que no se vea un cambio de color al abrir
applyTheme(toDateKey(new Date()))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
