import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Cartao } from './Cartao'

type Props = { titulo: string; aoFechar: () => void; children: ReactNode }

export function Dialogo({ titulo, aoFechar, children }: Props) {
  const janela = useRef<HTMLDivElement>(null)
  useEffect(() => janela.current?.focus(), [])

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.key === 'Escape') aoFechar()
  }

  return (
    <div className="dialogo__fundo" onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar()}>
      <div ref={janela} className="dialogo" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} onKeyDown={aoTeclar}>
        <Cartao costura className="dialogo__cartao">
          <h2 className="title dialogo__titulo">{titulo}</h2>
          {children}
        </Cartao>
      </div>
    </div>
  )
}
