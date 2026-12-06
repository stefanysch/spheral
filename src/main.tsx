import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/componentes.css'
import { Inicio } from './Inicio'

createRoot(document.getElementById('raiz') as HTMLElement).render(<Inicio />)
