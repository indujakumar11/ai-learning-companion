import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ProgressProvider } from './hooks/useProgress.jsx'
import { startApp } from './services/app/install.js'
import './styles/base.css'
import './styles/pages.css'
import './styles/lesson.css'

startApp()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ProgressProvider>
      <App />
    </ProgressProvider>
  </StrictMode>,
)
