import { useId } from 'react'

const POSICOES = [1, 2, 3, 4, 5]
const CONTORNO = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z'

type Props = {
  /** de 0 a 5, de meia em meia: valores quebrados vão para a meia estrela mais próxima */
  valor?: number
  aoMudar?: (nota: number) => void
}

const falar = (n: number) => String(n).replace('.', ',')

function Estrela({ estado }: { estado: 'cheia' | 'meia' | 'vazia' }) {
  const recorte = useId().replace(/:/g, '')
  const classe = estado === 'cheia' ? 'star' : estado === 'meia' ? 'star star--half' : 'star star--empty'
  return (
    <svg className={classe} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      {estado === 'meia' && (
        <defs>
          <clipPath id={recorte}><rect x="0" y="0" width="12" height="24" /></clipPath>
        </defs>
      )}
      <path d={CONTORNO} fill={estado === 'cheia' ? 'currentColor' : 'none'} stroke={estado === 'meia' ? 'var(--text-muted)' : 'currentColor'} strokeWidth="1.5" strokeLinejoin="round" />
      {estado === 'meia' && <path d={CONTORNO} fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" clipPath={`url(#${recorte})`} />}
    </svg>
  )
}

export function Estrelas({ valor, aoMudar }: Props) {
  const nota = Math.min(5, Math.max(0, Math.round((valor ?? 0) * 2) / 2 || 0))
  const estadoDe = (n: number) => (n <= nota ? 'cheia' : n - 0.5 === nota ? 'meia' : 'vazia')

  if (!aoMudar) {
    return (
      <span className="estrelas" role="img" aria-label={`nota: ${falar(nota)} de 5`}>
        {POSICOES.map((n) => <Estrela key={n} estado={estadoDe(n)} />)}
      </span>
    )
  }

  return (
    <span className="estrelas" role="group" aria-label="nota do livro">
      {POSICOES.map((n) => (
        <span key={n} className="estrelas__estrela">
          <Estrela estado={estadoDe(n)} />
          {[n - 0.5, n].map((meia) => (
            <button
              key={meia}
              type="button"
              className={`estrelas__metade ${meia === n ? 'estrelas__metade--direita' : 'estrelas__metade--esquerda'}`}
              aria-label={`${falar(meia)} ${meia <= 1 ? 'estrela' : 'estrelas'}`}
              aria-pressed={meia === nota}
              onClick={() => aoMudar(meia)}
            />
          ))}
        </span>
      ))}
    </span>
  )
}
