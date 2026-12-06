import type { KeyboardEvent } from 'react'

export type Aba = { id: string; rotulo: string; contagem?: number }

type Props = {
  rotulo: string
  abas: Aba[]
  ativa: string
  aoMudar: (id: string) => void
}

const PASSOS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 }

export function Abas({ rotulo, abas, ativa, aoMudar }: Props) {
  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const passo = PASSOS[evento.key]
    if (!passo) return
    evento.preventDefault()
    const proximo = (indice + passo + abas.length) % abas.length
    const irmaos = evento.currentTarget.parentElement?.children
    ;(irmaos?.[proximo] as HTMLElement | undefined)?.focus()
    aoMudar(abas[proximo].id)
  }

  return (
    <div className="abas" role="tablist" aria-label={rotulo}>
      {abas.map((aba, indice) => (
        <button
          key={aba.id}
          type="button"
          role="tab"
          className="tab"
          aria-selected={aba.id === ativa}
          tabIndex={aba.id === ativa ? 0 : -1}
          onClick={() => aoMudar(aba.id)}
          onKeyDown={(evento) => aoTeclar(evento, indice)}
        >
          {aba.contagem === undefined ? aba.rotulo : `${aba.rotulo} · ${aba.contagem}`}
        </button>
      ))}
    </div>
  )
}
