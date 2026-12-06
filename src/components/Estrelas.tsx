const POSICOES = [1, 2, 3, 4, 5]

type Props = {
  valor?: number
  aoMudar?: (nota: number) => void
}

export function Estrelas({ valor, aoMudar }: Props) {
  const nota = Math.min(5, Math.max(0, Math.round(valor ?? 0) || 0))
  const classe = (n: number) => (n <= nota ? 'star' : 'star star--empty')
  const simbolo = (n: number) => (n <= nota ? '★' : '☆')

  if (!aoMudar) {
    return (
      <span className="estrelas" role="img" aria-label={`nota: ${nota} de 5`}>
        {POSICOES.map((n) => <span key={n} className={classe(n)} aria-hidden="true">{simbolo(n)}</span>)}
      </span>
    )
  }

  return (
    <span className="estrelas" role="group" aria-label="nota do livro">
      {POSICOES.map((n) => (
        <button
          key={n}
          type="button"
          className={`estrelas__botao ${classe(n)}`}
          aria-label={n === 1 ? '1 estrela' : `${n} estrelas`}
          aria-pressed={n === nota}
          onClick={() => aoMudar(n)}
        >
          {simbolo(n)}
        </button>
      ))}
    </span>
  )
}
