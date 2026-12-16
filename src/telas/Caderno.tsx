import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { excluirAnotacao, listarAnotacoes } from '../anotacoes/api'
import { contarPorTipo, filtrarAnotacoes, ordenarAnotacoes, type FiltroIntensidade, type FiltroTipo } from '../anotacoes/regras'
import { TIPOS, type Anotacao } from '../anotacoes/tipos'
import { sair } from '../auth/servico'
import { Abas, type Aba } from '../components/Abas'
import { BarraLateral } from '../components/BarraLateral'
import { Botao } from '../components/Botao'
import { Dialogo } from '../components/Dialogo'
import { FolhaAnotacao } from '../components/FolhaAnotacao'
import { atualizarLivro, buscarLivro, type Mudancas } from '../livros/api'
import type { Livro } from '../livros/tipos'
import { FichaLivro } from './FichaLivro'

const ABA_CADERNO: Aba[] = [{ id: 'anotacoes', rotulo: 'anotações' }]
const ABAS_INTENSIDADE: Aba[] = ['todas', '1', '2', '3', '4', '5'].map((n) => ({ id: n, rotulo: n }))

type Estado = 'carregando' | 'pronto' | 'naoEncontrado' | 'erro'
type EstadoAnotacoes = 'carregando' | 'pronto' | 'erro'

const mensagemDe = (falha: unknown) => (falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')

export function Caderno() {
  const { id = '' } = useParams()
  const [livro, setLivro] = useState<Livro | null>(null)
  const [estado, setEstado] = useState<Estado>('carregando')
  const [erro, setErro] = useState('')
  const [erroSaida, setErroSaida] = useState('')
  const pedido = useRef(0)

  const [anotacoes, setAnotacoes] = useState<Anotacao[]>([])
  const [estadoAnotacoes, setEstadoAnotacoes] = useState<EstadoAnotacoes>('carregando')
  const [erroAnotacoes, setErroAnotacoes] = useState('')
  const [tipo, setTipo] = useState<FiltroTipo>('todas')
  const [intensidade, setIntensidade] = useState<FiltroIntensidade>('todas')
  const [aExcluir, setAExcluir] = useState<Anotacao | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState('')

  const carregarAnotacoes = useCallback(async (cadernoId: string) => {
    setEstadoAnotacoes('carregando')
    try {
      setAnotacoes(await listarAnotacoes(cadernoId))
      setEstadoAnotacoes('pronto')
    } catch (falha) {
      setErroAnotacoes(mensagemDe(falha))
      setEstadoAnotacoes('erro')
    }
  }, [])

  const carregar = useCallback(async () => {
    setEstado('carregando')
    try {
      const achado = await buscarLivro(id)
      setLivro(achado)
      setEstado(achado ? 'pronto' : 'naoEncontrado')
      if (achado) void carregarAnotacoes(achado.cadernoId)
    } catch (falha) {
      setErro(mensagemDe(falha))
      setEstado('erro')
    }
  }, [id, carregarAnotacoes])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // a tela muda na hora; se o banco recusar, volta ao que era
  async function mudar(mudancas: Mudancas) {
    const anterior = livro
    const numero = ++pedido.current
    setLivro((atual) => atual && { ...atual, ...mudancas })
    try {
      const salvo = await atualizarLivro(id, mudancas)
      if (numero === pedido.current) setLivro(salvo)
    } catch (falha) {
      if (numero === pedido.current) setLivro(anterior)
      throw falha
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

  async function confirmarExclusao() {
    if (!aExcluir || excluindo) return
    setExcluindo(true)
    setErroExclusao('')
    try {
      await excluirAnotacao(aExcluir.id)
      const apagada = aExcluir.id
      setAnotacoes((lista) => lista.filter((n) => n.id !== apagada))
      setAExcluir(null)
    } catch (falha) {
      setAExcluir(null)
      setErroExclusao(mensagemDe(falha))
    } finally {
      setExcluindo(false)
    }
  }

  // as contagens dos tipos olham todas as anotações; só a lista obedece aos filtros
  const contagens = contarPorTipo(anotacoes)
  const abasTipo: Aba[] = (['todas', ...TIPOS] as const).map((t) => ({ id: t, rotulo: t, contagem: contagens[t] }))
  const visiveis = ordenarAnotacoes(filtrarAnotacoes(anotacoes, tipo, intensidade))

  return (
    <div className="casca bg-spheral">
      <BarraLateral aoSair={aoSair} aqui={false} />
      <main className="estante caderno">
        <Link to="/" className="caderno__voltar">voltar para a estante</Link>
        {erroSaida && <p role="alert" className="erro">{erroSaida}</p>}

        {estado === 'carregando' && <p className="estante__aviso">carregando…</p>}
        {estado === 'naoEncontrado' && <p className="estante__aviso">livro não encontrado</p>}
        {estado === 'erro' && (
          <div className="estante__aviso">
            <p role="alert" className="erro">{erro}</p>
            <Botao onClick={() => void carregar()}>tentar de novo</Botao>
          </div>
        )}

        {estado === 'pronto' && livro && (
          <>
            <FichaLivro livro={livro} aoMudar={mudar} totalAnotacoes={estadoAnotacoes === 'pronto' ? anotacoes.length : null} />
            <div className="caderno__folha-area">
              <Abas rotulo="partes do caderno" abas={ABA_CADERNO} ativa="anotacoes" aoMudar={() => {}} />

              <div className="caderno__filtros">
                <Abas rotulo="filtro por tipo de anotação" abas={abasTipo} ativa={tipo} aoMudar={(t) => setTipo(t as FiltroTipo)} />
                <Link to={`/livros/${livro.id}/anotar`} className="btn btn--primary">+ nova anotação</Link>
              </div>
              <div className="caderno__intensidade">
                <span className="label campo__rotulo">intensidade</span>
                <Abas
                  rotulo="filtro por intensidade"
                  abas={ABAS_INTENSIDADE}
                  ativa={String(intensidade)}
                  aoMudar={(n) => setIntensidade(n === 'todas' ? 'todas' : Number(n))}
                />
              </div>

              {erroExclusao && <p role="alert" className="erro">{erroExclusao}</p>}
              {estadoAnotacoes === 'carregando' && <p className="estante__aviso">carregando anotações…</p>}
              {estadoAnotacoes === 'erro' && (
                <div className="estante__aviso">
                  <p role="alert" className="erro">{erroAnotacoes}</p>
                  <Botao onClick={() => void carregarAnotacoes(livro.cadernoId)}>tentar de novo</Botao>
                </div>
              )}
              {estadoAnotacoes === 'pronto' && anotacoes.length === 0 && <p className="estante__aviso">ainda sem anotações</p>}
              {estadoAnotacoes === 'pronto' && anotacoes.length > 0 && visiveis.length === 0 && (
                <p className="estante__aviso">nenhuma anotação aqui</p>
              )}
              {visiveis.length > 0 && (
                <div className="caderno__lista">
                  {visiveis.map((nota) => (
                    <div key={nota.id} className="anotacao-item">
                      <FolhaAnotacao tipo={nota.tipo} pagina={nota.pagina} texto={nota.texto} intensidade={nota.intensidade} />
                      <div className="anotacao-item__acoes">
                        <Link to={`/livros/${livro.id}/anotacoes/${nota.id}`} className="btn">editar</Link>
                        <Botao onClick={() => setAExcluir(nota)}>excluir</Botao>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {aExcluir && (
        <Dialogo titulo="excluir anotação?" aoFechar={() => setAExcluir(null)}>
          <p>essa anotação sai do caderno para sempre.</p>
          <div className="dialogo__acoes">
            <Botao onClick={() => setAExcluir(null)}>cancelar</Botao>
            <Botao variante="principal" disabled={excluindo} onClick={() => void confirmarExclusao()}>excluir</Botao>
          </div>
        </Dialogo>
      )}
    </div>
  )
}
