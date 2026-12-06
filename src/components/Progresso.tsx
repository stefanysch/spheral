import { calcularProgresso } from '../livros/regras'

type Props = { paginaAtual: number; totalPaginas: number }

export function Progresso({ paginaAtual, totalPaginas }: Props) {
  const p = calcularProgresso(paginaAtual, totalPaginas)
  return (
    <div className="progresso">
      <div className="progress" role="progressbar" aria-label="progresso da leitura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.porcentagem}>
        <span style={{ width: `${p.porcentagem}%` }} />
      </div>
      <p className="label progresso__texto">p. {p.paginaAtual} de {p.totalPaginas} · {p.porcentagem}%</p>
    </div>
  )
}
