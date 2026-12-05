export function Abas({ rotulo, abas, ativa, aoMudar }) {
  function aoTeclar(evento, indice) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
    if (!passo) return
    evento.preventDefault()
    const proximo = (indice + passo + abas.length) % abas.length
    evento.currentTarget.parentElement.children[proximo].focus()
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
