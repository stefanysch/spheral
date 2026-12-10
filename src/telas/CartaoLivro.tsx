import { Link } from 'react-router-dom'
import { Botao } from '../components/Botao'
import { Capa } from '../components/Capa'
import { Estrelas } from '../components/Estrelas'
import { Progresso } from '../components/Progresso'
import type { Livro } from '../livros/tipos'

type Props = { livro: Livro; indice?: number; aoEditar: () => void; aoExcluir: () => void }

export function CartaoLivro({ livro, indice = 0, aoEditar, aoExcluir }: Props) {
  return (
    <article className="cartao-livro" data-situacao={livro.situacao} style={{ '--i': Math.min(indice, 12) } as React.CSSProperties}>
      <Link to={`/livros/${livro.id}`} className="cartao-livro__capa" aria-label={`abrir o caderno de ${livro.titulo}`}><Capa titulo={livro.titulo} favorito={livro.favorito} /></Link>
      <h2 className="so-leitor">{livro.titulo}</h2>
      {livro.autoria && <p className="cartao-livro__autoria">{livro.autoria}</p>}
      <span className="label cartao-livro__situacao">{livro.situacao}</span>
      <Progresso paginaAtual={livro.paginaAtual} totalPaginas={livro.totalPaginas} />
      <Estrelas valor={livro.nota} />
      <div className="cartao-livro__acoes">
        <Botao onClick={aoEditar}>editar</Botao>
        <Botao onClick={aoExcluir}>excluir</Botao>
      </div>
    </article>
  )
}
