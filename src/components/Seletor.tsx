import { useId, useState, type KeyboardEvent } from 'react'

type Props = {
  rotulo: string
  opcoes: string[]
  valor: string
  aoMudar: (valor: string) => void
}

// seletor próprio: a lista nativa é desenhada pelo navegador e não aceita o estilo do spheral
export function Seletor({ rotulo, opcoes, valor, aoMudar }: Props) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [destaque, setDestaque] = useState(0)
  const idOpcao = (indice: number) => `${id}-opcao-${indice}`

  function abrir() {
    setDestaque(Math.max(0, opcoes.indexOf(valor)))
    setAberto(true)
  }

  function escolher(opcao: string) {
    setAberto(false)
    if (opcao !== valor) aoMudar(opcao)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>) {
    const { key } = evento
    if (!aberto) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        evento.preventDefault()
        abrir()
      }
      return
    }
    if (key === 'Tab') return setAberto(false)
    const destinos: Record<string, number> = {
      ArrowDown: Math.min(opcoes.length - 1, destaque + 1),
      ArrowUp: Math.max(0, destaque - 1),
      Home: 0,
      End: opcoes.length - 1,
    }
    if (!(key in destinos) && !['Enter', ' ', 'Escape'].includes(key)) return
    evento.preventDefault()
    // o esc fecha só a lista, não a janela em volta
    evento.stopPropagation()
    if (key in destinos) setDestaque(destinos[key])
    else if (key === 'Escape') setAberto(false)
    else escolher(opcoes[destaque])
  }

  return (
    <div className="campo seletor">
      <label className="label campo__rotulo" id={`${id}-rotulo`} htmlFor={id}>{rotulo}</label>
      <button
        type="button"
        id={id}
        className="input seletor__botao"
        role="combobox"
        aria-labelledby={`${id}-rotulo`}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={aberto ? `${id}-lista` : undefined}
        aria-activedescendant={aberto ? idOpcao(destaque) : undefined}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={aoTeclar}
        onBlur={() => setAberto(false)}
      >
        {valor}
      </button>
      {aberto && (
        <ul className="seletor__lista" role="listbox" id={`${id}-lista`} aria-labelledby={`${id}-rotulo`}>
          {opcoes.map((opcao, indice) => (
            <li
              key={opcao}
              id={idOpcao(indice)}
              role="option"
              className="seletor__opcao"
              aria-selected={opcao === valor}
              data-destaque={indice === destaque}
              onMouseDown={(evento) => evento.preventDefault()}
              onMouseEnter={() => setDestaque(indice)}
              onClick={() => escolher(opcao)}
            >
              {opcao}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
