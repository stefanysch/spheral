import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './Logo'

type Props = { aoSair: () => void; aqui?: boolean; children?: ReactNode }

// barra lateral em clima de terminal: linha de comando, lista com marcador e saída
export function BarraLateral({ aoSair, aqui = true, children }: Props) {
  return (
    <nav className="indice" aria-label="menu">
      <Logo variante="horizontal" largura={150} />
      <p className="indice__prompt" aria-hidden="true">
        <span className="indice__usuario">spheral</span>:<span className="indice__caminho">~/estante</span>$<i className="indice__cursor" />
      </p>
      <Link to="/" className="indice__linha" aria-current={aqui ? 'page' : undefined}>estante</Link>
      {children}
      <button type="button" className="indice__linha indice__sair" onClick={aoSair}>sair</button>
    </nav>
  )
}
