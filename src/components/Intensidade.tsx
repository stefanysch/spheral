const POSICOES = [1, 2, 3, 4, 5]

type Props = {
  /** de 1 a 5; vazio quando a pessoa não marcou */
  valor: number | null
  /** sem isto o componente só mostra; com isto cada quadrado vira um botão */
  aoMudar?: (valor: number | null) => void
}

export function Intensidade({ valor, aoMudar }: Props) {
  const quadrado = (n: number) =>
    `intensidade__quadrado${valor !== null && n <= valor ? ' intensidade__quadrado--cheio' : ''}`

  if (!aoMudar) {
    return (
      <span className="intensidade" role="img" aria-label={valor === null ? 'intensidade: não marcada' : `intensidade: ${valor} de 5`}>
        {POSICOES.map((n) => <span key={n} className={quadrado(n)} aria-hidden="true" />)}
      </span>
    )
  }

  // clicar no valor já marcado tira a marca: a intensidade é opcional
  return (
    <span className="intensidade" role="group" aria-label="intensidade">
      {POSICOES.map((n) => (
        <button
          key={n}
          type="button"
          className={`intensidade__botao ${quadrado(n)}`}
          aria-pressed={valor === n}
          onClick={() => aoMudar(valor === n ? null : n)}
        >
          {n}
        </button>
      ))}
    </span>
  )
}
