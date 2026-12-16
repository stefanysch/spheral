import { useState } from 'react'
import { Botao } from '../components/Botao'
import { Campo } from '../components/Campo'
import { Seletor } from '../components/Seletor'
import { Capa } from '../components/Capa'
import { Coracao } from '../components/Coracao'
import { Estrelas } from '../components/Estrelas'
import { Progresso } from '../components/Progresso'
import type { Mudancas } from '../livros/api'
import { validarLivro } from '../livros/regras'
import { SITUACOES, type Livro, type Situacao } from '../livros/tipos'

type Props = {
  livro: Livro
  aoMudar: (mudancas: Mudancas) => Promise<void>
  /** quantas anotações o caderno tem; vazio enquanto ainda carrega */
  totalAnotacoes: number | null
}

export function FichaLivro({ livro, aoMudar, totalAnotacoes }: Props) {
  const [pagina, setPagina] = useState(String(livro.paginaAtual))
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // o campo acompanha a página do livro no mesmo desenho (relendo zera; uma recusa do banco devolve)
  const [paginaDoLivro, setPaginaDoLivro] = useState(livro.paginaAtual)
  if (paginaDoLivro !== livro.paginaAtual) {
    setPaginaDoLivro(livro.paginaAtual)
    setPagina(String(livro.paginaAtual))
  }

  async function mudar(mudancas: Mudancas) {
    setErro('')
    setSalvando(true)
    try {
      await aoMudar(mudancas)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')
    } finally {
      setSalvando(false)
    }
  }

  function salvarPagina() {
    const numero = pagina.trim() === '' ? NaN : Number(pagina)
    const erros = validarLivro({ titulo: livro.titulo, totalPaginas: livro.totalPaginas, paginaAtual: numero })
    if (erros.length) {
      setErro(erros.join('; '))
      return
    }
    void mudar({ paginaAtual: numero })
  }

  return (
    <section className="card card--stitch ficha" aria-label="ficha do livro">
      <div className="ficha__capa"><Capa titulo={livro.titulo} favorito={livro.favorito} /></div>
      <div className="ficha__dados">
        <h1 className="title ficha__titulo">{livro.titulo}</h1>
        {livro.autoria && <p className="ficha__autoria">{livro.autoria}</p>}

        <div className="ficha__nota">
          <Estrelas valor={livro.nota} aoMudar={(nota) => void mudar({ nota })} />
          <Coracao ativo={livro.favorito} aoMudar={(favorito) => void mudar({ favorito })} />
        </div>

        <Progresso paginaAtual={livro.paginaAtual} totalPaginas={livro.totalPaginas} />

        <div className="ficha__campos">
          <Seletor rotulo="situação" opcoes={[...SITUACOES]} valor={livro.situacao} aoMudar={(situacao) => void mudar({ situacao: situacao as Situacao, ...(situacao === 'relendo' ? { paginaAtual: 0 } : {}) })} />
          <Campo rotulo="parei na página" type="number" min={0} max={livro.totalPaginas} value={pagina} onChange={(e) => setPagina(e.target.value)} />
          <Botao disabled={salvando} onClick={salvarPagina}>marcar</Botao>
        </div>

        <dl className="ficha__numeros">
          <div><dd className="title">{totalAnotacoes ?? '–'}</dd><dt className="label">anotações</dt></div>
        </dl>

        {erro && <p role="alert" className="erro">{erro}</p>}
      </div>
    </section>
  )
}
