import { useCallback, useEffect, useMemo, useState } from 'react'
import { sair } from '../auth/servico'
import type { Aba } from '../components/Abas'
import { BarraLateral } from '../components/BarraLateral'
import { Botao } from '../components/Botao'
import { Campo } from '../components/Campo'
import { Seletor } from '../components/Seletor'
import { Dialogo } from '../components/Dialogo'
import { Numero } from '../components/Numero'
import { Sumario } from '../components/Sumario'
import { atualizarLivro, criarLivro, excluirLivro, listarLivros } from '../livros/api'
import { contarPorFiltro } from '../livros/regras'
import type { Livro, NovoLivro, Situacao } from '../livros/tipos'
import { CartaoLivro } from './CartaoLivro'
import { FormularioLivro } from './FormularioLivro'

type Filtro = 'todos' | 'favoritos' | Situacao
type Janela = null | { tipo: 'novo' } | { tipo: 'editar'; livro: Livro } | { tipo: 'excluir'; livro: Livro }

const FILTROS: [Filtro, string][] = [
  ['todos', 'todos'], ['favoritos', 'favoritos'], ['lendo', 'lendo'], ['quero ler', 'quero ler'],
  ['lido', 'lidos'], ['relendo', 'relendo'], ['abandonei', 'abandonei'],
]
const ORDENACOES = ['mais recentes', 'título', 'nota']
const GENERICA = 'algo deu errado, tente de novo'

const mensagemDe = (erro: unknown) => (erro instanceof Error ? erro.message : GENERICA)
const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const porTitulo = (a: Livro, b: Livro) => a.titulo.localeCompare(b.titulo, 'pt-BR')

export function Estante() {
  const [livros, setLivros] = useState<Livro[]>([])
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'erro'>('carregando')
  const [erroCarga, setErroCarga] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState('mais recentes')
  const [janela, setJanela] = useState<Janela>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroJanela, setErroJanela] = useState('')
  const [erroSaida, setErroSaida] = useState('')

  const carregar = useCallback(async () => {
    setEstado('carregando')
    try {
      setLivros(await listarLivros())
      setEstado('pronto')
    } catch (falha) {
      setErroCarga(mensagemDe(falha))
      setEstado('erro')
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const contagens = useMemo(() => contarPorFiltro(livros), [livros])
  const abas: Aba[] = FILTROS.map(([id, rotulo]) => ({ id, rotulo, contagem: contagens[id] }))

  const painel = useMemo(() => {
    const avaliados = livros.filter((livro) => livro.nota > 0)
    return {
      paginas: livros.reduce((soma, livro) => soma + livro.paginaAtual, 0),
      lidos: contagens.lido,
      lendo: contagens.lendo,
      media: avaliados.length ? avaliados.reduce((soma, livro) => soma + livro.nota, 0) / avaliados.length : 0,
    }
  }, [livros, contagens])

  const visiveis = useMemo(() => {
    const termo = normalizar(busca.trim())
    const lista = livros.filter((livro) => {
      const noFiltro = filtro === 'todos' || (filtro === 'favoritos' ? livro.favorito : livro.situacao === filtro)
      return noFiltro && (!termo || normalizar(`${livro.titulo} ${livro.autoria ?? ''}`).includes(termo))
    })
    if (ordem === 'título') lista.sort(porTitulo)
    else if (ordem === 'nota') lista.sort((a, b) => b.nota - a.nota || porTitulo(a, b))
    return lista
  }, [livros, filtro, busca, ordem])

  function fechar() {
    setJanela(null)
    setErroJanela('')
  }

  async function salvar(dados: NovoLivro) {
    if (janela?.tipo === 'editar') {
      const atualizado = await atualizarLivro(janela.livro.id, { ...dados, autoria: dados.autoria ?? null })
      setLivros((atuais) => atuais.map((livro) => (livro.id === atualizado.id ? atualizado : livro)))
    } else {
      const criado = await criarLivro(dados)
      setLivros((atuais) => [criado, ...atuais])
    }
    fechar()
  }

  async function confirmarExclusao(livro: Livro) {
    if (excluindo) return
    setExcluindo(true)
    setErroJanela('')
    try {
      await excluirLivro(livro.id)
      setLivros((atuais) => atuais.filter((outro) => outro.id !== livro.id))
      fechar()
    } catch (falha) {
      setErroJanela(mensagemDe(falha))
    } finally {
      setExcluindo(false)
    }
  }

  async function aoSair() {
    setErroSaida('')
    try {
      await sair()
    } catch (falha) {
      setErroSaida(mensagemDe(falha))
    }
  }

  return (
    <div className="casca bg-spheral">
      <BarraLateral aoSair={aoSair}>
        {estado === 'pronto' && livros.length > 0 && (
          <Sumario rotulo="filtros da estante" itens={abas} ativo={filtro} aoMudar={(id) => setFiltro(id as Filtro)} />
        )}
      </BarraLateral>
      <main className="estante">
        <header className="estante__cabecalho">
          <h1 className="title">minha estante</h1>
          {estado === 'pronto' && livros.length > 0 && (
            <p className="label estante__resumo">{visiveis.length} de {livros.length} {livros.length === 1 ? 'livro' : 'livros'}</p>
          )}
        </header>
        {estado === 'pronto' && livros.length > 0 && (
          <dl className="painel">
            <div><dd className="title"><Numero valor={painel.paginas} /></dd><dt className="label">páginas lidas</dt></div>
            <div><dd className="title"><Numero valor={painel.lidos} /></dd><dt className="label">livros lidos</dt></div>
            <div><dd className="title"><Numero valor={painel.lendo} /></dd><dt className="label">lendo agora</dt></div>
            <div><dd className="title">{painel.media ? <Numero valor={painel.media} decimais={1} /> : '–'}</dd><dt className="label">nota média</dt></div>
          </dl>
        )}
        <div className="estante__ferramentas">
          <Campo rotulo="buscar" type="search" placeholder="título ou autoria" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <Seletor rotulo="ordenar" opcoes={ORDENACOES} valor={ordem} aoMudar={setOrdem} />
          <Botao variante="principal" onClick={() => setJanela({ tipo: 'novo' })}>+ novo livro</Botao>
        </div>

        {erroSaida && <p role="alert" className="erro">{erroSaida}</p>}

        {estado === 'carregando' && <p className="estante__aviso">carregando…</p>}

        {estado === 'erro' && (
          <div className="estante__aviso">
            <p role="alert" className="erro">{erroCarga}</p>
            <Botao onClick={() => void carregar()}>tentar de novo</Botao>
          </div>
        )}

        {estado === 'pronto' && livros.length === 0 && (
          <div className="estante__aviso">
            <p className="estante__vazio title">sua estante está vazia</p>
            <p>cadastre o primeiro livro em “+ novo livro”.</p>
          </div>
        )}

        {estado === 'pronto' && livros.length > 0 && (
          <>
            {visiveis.length === 0 ? (
              <p className="estante__aviso">nenhum livro aqui</p>
            ) : (
              <div className="grade" key={filtro + ordem}>
                {visiveis.map((livro, indice) => (
                  <CartaoLivro
                    key={livro.id}
                    livro={livro}
                    indice={indice}
                    aoEditar={() => setJanela({ tipo: 'editar', livro })}
                    aoExcluir={() => setJanela({ tipo: 'excluir', livro })}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {janela?.tipo === 'novo' && (
        <Dialogo titulo="novo livro" aoFechar={fechar}>
          <FormularioLivro aoSalvar={salvar} aoCancelar={fechar} />
        </Dialogo>
      )}
      {janela?.tipo === 'editar' && (
        <Dialogo titulo="editar livro" aoFechar={fechar}>
          <FormularioLivro livro={janela.livro} aoSalvar={salvar} aoCancelar={fechar} />
        </Dialogo>
      )}
      {janela?.tipo === 'excluir' && (
        <Dialogo titulo="excluir livro" aoFechar={fechar}>
          <p>excluir este livro apaga o caderno e as anotações. não dá para desfazer.</p>
          {erroJanela && <p role="alert" className="erro">{erroJanela}</p>}
          <div className="dialogo__acoes">
            <Botao onClick={fechar}>cancelar</Botao>
            <Botao className="btn--perigo" disabled={excluindo} onClick={() => void confirmarExclusao(janela.livro)}>
              {excluindo ? 'excluindo…' : 'excluir'}
            </Botao>
          </div>
        </Dialogo>
      )}
    </div>
  )
}
