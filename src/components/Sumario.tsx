import type { KeyboardEvent } from 'react'
import type { Aba } from './Abas'

type Props = {
  rotulo: string
  itens: Aba[]
  ativo: string
  aoMudar: (id: string) => void
}

const PASSOS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

// filtros em forma de sumário de livro: título, pontilhado e número
export function Sumario({ rotulo, itens, ativo, aoMudar }: Props) {
  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const passo = PASSOS[evento.key]
    if (!passo) return
    evento.preventDefault()
    const proximo = (indice + passo + itens.length) % itens.length
    const irmaos = evento.currentTarget.parentElement?.children
    ;(irmaos?.[proximo] as HTMLElement | undefined)?.focus()
    aoMudar(itens[proximo].id)
  }

  return (
    <div className="sumario" role="tablist" aria-orientation="vertical" aria-label={rotulo}>
      {itens.map((item, indice) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          className="sumario__item"
          aria-selected={item.id === ativo}
          aria-label={`${item.rotulo} · ${item.contagem ?? 0}`}
          tabIndex={item.id === ativo ? 0 : -1}
          onClick={() => aoMudar(item.id)}
          onKeyDown={(evento) => aoTeclar(evento, indice)}
        >
          <span>{item.rotulo}</span>
          <span className="sumario__pontos" aria-hidden="true" />
          <span className="sumario__sep" aria-hidden="true"> · </span>
          <span className="sumario__numero" aria-hidden="true">{item.contagem ?? 0}</span>
        </button>
      ))}
    </div>
  )
}
