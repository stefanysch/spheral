import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/componentes.css'
import { App } from './App'
import { SessaoProvider } from './auth/SessaoProvider'

createRoot(document.getElementById('raiz') as HTMLElement).render(
  <BrowserRouter>
    <SessaoProvider>
      <App />
    </SessaoProvider>
  </BrowserRouter>,
)
