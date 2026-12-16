import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'

type Props = {
  aoSair: () => void
  aqui?: boolean
  /**
   * telas com texto por salvar usam isto: em vez de sair na hora, "estante" e "sair"
   * entregam a ação para a tela decidir se prossegue (por exemplo, perguntando antes)
   */
  interceptar?: (acao: () => void) => void
  children?: ReactNode
}

// barra lateral em clima de terminal: linha de comando, lista com marcador e saída
export function BarraLateral({ aoSair, aqui = true, interceptar, children }: Props) {
  const navegar = useNavigate()

  function irParaEstante(evento: MouseEvent) {
    if (!interceptar) return
    evento.preventDefault()
    interceptar(() => navegar('/'))
  }

  return (
    <nav className="indice" aria-label="menu">
      <Logo variante="horizontal" largura={150} />
      <p className="indice__prompt" aria-hidden="true">
        <span className="indice__usuario">spheral</span>:<span className="indice__caminho">~/estante</span>$<i className="indice__cursor" />
      </p>
      <Link to="/" className="indice__linha" aria-current={aqui ? 'page' : undefined} onClick={irParaEstante}>estante</Link>
      {children}
      <button type="button" className="indice__linha indice__sair" onClick={() => (interceptar ? interceptar(aoSair) : aoSair())}>sair</button>
    </nav>
  )
}
