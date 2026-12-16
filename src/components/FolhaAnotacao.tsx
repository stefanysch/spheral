import type { Tipo } from '../anotacoes/tipos'
import { Intensidade } from './Intensidade'

type Props = {
  tipo: Tipo
  /** vazio enquanto a pessoa ainda não digitou a página */
  pagina: number | null
  texto: string
  intensidade: number | null
}

/** a anotação como ela fica no caderno: folha de papel com fita adesiva nos cantos */
export function FolhaAnotacao({ tipo, pagina, texto, intensidade }: Props) {
  const cabecalho = pagina === null ? tipo : `p. ${pagina} · ${tipo}`
  return (
    <article className="paper folha-anotacao">
      <p className="folha-anotacao__cabecalho label">{cabecalho}</p>
      {texto.trim() ? (
        <p className="folha-anotacao__texto">{texto}</p>
      ) : (
        <p className="folha-anotacao__vazio">sua anotação aparece aqui</p>
      )}
      {intensidade !== null && <Intensidade valor={intensidade} />}
    </article>
  )
}
