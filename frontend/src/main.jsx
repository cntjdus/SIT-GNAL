import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/theme.css'
import { ThemeProvider } from './contexts/ThemeProvider.jsx'
import App from './App.jsx'

const root = document.getElementById('root')
if (!root) throw new Error('The application root is missing.')

createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
)
