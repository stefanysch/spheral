import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { atualizarAnotacao, buscarAnotacao, criarAnotacao } from '../anotacoes/api'
import { LIMITE_TEXTO_ANOTACAO, validarAnotacao } from '../anotacoes/regras'
import { TIPOS, type Anotacao, type Tipo } from '../anotacoes/tipos'
import { sair } from '../auth/servico'
import { BarraLateral } from '../components/BarraLateral'
import { Botao } from '../components/Botao'
import { Campo } from '../components/Campo'
import { Dialogo } from '../components/Dialogo'
import { FolhaAnotacao } from '../components/FolhaAnotacao'
import { Intensidade } from '../components/Intensidade'
import { buscarLivro } from '../livros/api'
import type { Livro } from '../livros/tipos'

type Estado = 'carregando' | 'pronto' | 'livroNaoEncontrado' | 'notaNaoEncontrada' | 'erro'

/** o que a pessoa preencheu; a página fica como texto enquanto ela digita */
type Rascunho = { tipo: Tipo; pagina: string; texto: string; intensidade: number | null }

const chaveRascunho = (livroId: string) => `spheral:rascunho:${livroId}`
const mensagemDe = (falha: unknown) => (falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')

function lerRascunho(livroId: string): Rascunho | null {
  try {
    const bruto = sessionStorage.getItem(chaveRascunho(livroId))
    if (!bruto) return null
    const dado = JSON.parse(bruto) as Partial<Rascunho>
    const intensidadeOk = dado.intensidade === null || (typeof dado.intensidade === 'number' && dado.intensidade >= 1 && dado.intensidade <= 5)
    if (!TIPOS.includes(dado.tipo as Tipo) || typeof dado.pagina !== 'string' || typeof dado.texto !== 'string' || !intensidadeOk) return null
    return dado as Rascunho
  } catch {
    return null
  }
}

function guardarRascunho(livroId: string, rascunho: Rascunho | null) {
  try {
    if (rascunho) sessionStorage.setItem(chaveRascunho(livroId), JSON.stringify(rascunho))
    else sessionStorage.removeItem(chaveRascunho(livroId))
  } catch {
    // sem armazenamento (navegação privada cheia, por exemplo): o rascunho só não é guardado
  }
}

export function NovaAnotacao() {
  const { id = '', notaId } = useParams()
  const [livro, setLivro] = useState<Livro | null>(null)
  const [anotacao, setAnotacao] = useState<Anotacao | null>(null)
  const [estado, setEstado] = useState<Estado>('carregando')
  const [erro, setErro] = useState('')
  const [erroSaida, setErroSaida] = useState('')
  // ação à espera da resposta de "descartar o que você escreveu?"
  const [pendente, setPendente] = useState<null | (() => void)>(null)
  const sujo = useRef(false)

  const carregar = useCallback(async () => {
    setEstado('carregando')
    try {
      const achado = await buscarLivro(id)
      if (!achado) return setEstado('livroNaoEncontrado')
      if (notaId) {
        const nota = await buscarAnotacao(notaId)
        // a anotação precisa ser mesmo deste livro
        if (!nota || nota.cadernoId !== achado.cadernoId) return setEstado('notaNaoEncontrada')
        setAnotacao(nota)
      } else {
        setAnotacao(null)
      }
      setLivro(achado)
      setEstado('pronto')
    } catch (falha) {
      setErro(mensagemDe(falha))
      setEstado('erro')
    }
  }, [id, notaId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // se há o que perder, pergunta antes; senão, prossegue na hora
  const pedirSaida = useCallback((acao: () => void) => {
    if (sujo.current) setPendente(() => acao)
    else acao()
  }, [])

  async function aoSair() {
    setErroSaida('')
    try {
      await sair()
    } catch (falha) {
      setErroSaida(mensagemDe(falha))
    }
  }

  function descartar() {
    const acao = pendente
    guardarRascunho(id, null)
    sujo.current = false
    setPendente(null)
    acao?.()
  }

  return (
    <div className="casca bg-spheral">
      <BarraLateral aoSair={aoSair} aqui={false} interceptar={pedirSaida} />
      <main className="estante nova-anotacao">
        {erroSaida && <p role="alert" className="erro">{erroSaida}</p>}
        {estado === 'carregando' && <p className="estante__aviso">carregando…</p>}
        {estado === 'livroNaoEncontrado' && <p className="estante__aviso">livro não encontrado</p>}
        {estado === 'notaNaoEncontrada' && (
          <div className="estante__aviso">
            <p>anotação não encontrada</p>
            <Link to={`/livros/${id}`} className="caderno__voltar">voltar para o caderno</Link>
          </div>
        )}
        {estado === 'erro' && (
          <div className="estante__aviso">
            <p role="alert" className="erro">{erro}</p>
            <Botao onClick={() => void carregar()}>tentar de novo</Botao>
          </div>
        )}
        {estado === 'pronto' && livro && (
          <Formulario key={anotacao?.id ?? 'nova'} livro={livro} anotacao={anotacao} sujo={sujo} pedirSaida={pedirSaida} />
        )}
      </main>

      {pendente && (
        <Dialogo titulo="descartar o que você escreveu?" aoFechar={() => setPendente(null)}>
          <p>o que você escreveu nesta anotação será perdido.</p>
          <div className="dialogo__acoes">
            <Botao onClick={() => setPendente(null)}>continuar escrevendo</Botao>
            <Botao variante="principal" onClick={descartar}>descartar</Botao>
          </div>
        </Dialogo>
      )}
    </div>
  )
}

type PropsFormulario = {
  livro: Livro
  anotacao: Anotacao | null
  sujo: { current: boolean }
  pedirSaida: (acao: () => void) => void
}

function Formulario({ livro, anotacao, sujo, pedirSaida }: PropsFormulario) {
  const navegar = useNavigate()
  const vazio: Rascunho = anotacao
    ? { tipo: anotacao.tipo, pagina: String(anotacao.pagina), texto: anotacao.texto, intensidade: anotacao.intensidade }
    : { tipo: 'trecho', pagina: String(livro.paginaAtual), texto: '', intensidade: null }
  const inicial = useRef(vazio).current

  // só a anotação nova recupera rascunho; a edição parte sempre do que está salvo
  const [campos, setCampos] = useState<Rascunho>(() => (anotacao ? inicial : lerRascunho(livro.id) ?? inicial))
  const [erros, setErros] = useState<string[]>([])
  const enviando = useRef(false)
  const [salvando, setSalvando] = useState(false)

  const mudou =
    campos.tipo !== inicial.tipo || campos.pagina !== inicial.pagina || campos.texto !== inicial.texto || campos.intensidade !== inicial.intensidade
  sujo.current = mudou

  useEffect(() => () => { sujo.current = false }, [sujo])

  useEffect(() => {
    if (anotacao) return
    guardarRascunho(livro.id, mudou ? campos : null)
  }, [anotacao, campos, livro.id, mudou])

  // recarregar a página com texto por salvar: o navegador pergunta antes
  useEffect(() => {
    if (!mudou) return
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault()
      evento.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [mudou])

  const mudar = (parte: Partial<Rascunho>) => setCampos((atual) => ({ ...atual, ...parte }))
  const paginaNumero = campos.pagina.trim() === '' ? NaN : Number(campos.pagina)
  const voltarAoCaderno = () => navegar(`/livros/${livro.id}`)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (enviando.current) return
    const dados = { tipo: campos.tipo, pagina: paginaNumero, texto: campos.texto.trim(), intensidade: campos.intensidade }
    const invalidos = validarAnotacao({ ...dados, texto: campos.texto }, livro.totalPaginas)
    if (invalidos.length) {
      setErros(invalidos)
      return
    }
    setErros([])
    enviando.current = true
    setSalvando(true)
    try {
      if (anotacao) await atualizarAnotacao(anotacao.id, dados, livro.totalPaginas)
      else await criarAnotacao(livro.cadernoId, dados, livro.totalPaginas)
      guardarRascunho(livro.id, null)
      sujo.current = false
      voltarAoCaderno()
    } catch (falha) {
      const mensagens = (falha as { mensagens?: string[] }).mensagens
      setErros(mensagens ?? [mensagemDe(falha)])
      enviando.current = false
      setSalvando(false)
    }
  }

  const rotuloTexto = campos.tipo === 'palavra nova' ? 'palavra e significado' : 'texto'

  return (
    <>
      <Link
        to={`/livros/${livro.id}`}
        className="caderno__voltar"
        onClick={(evento) => {
          evento.preventDefault()
          pedirSaida(voltarAoCaderno)
        }}
      >
        voltar para o caderno
      </Link>
      <header className="nova-anotacao__cabecalho">
        <h1 className="title">{anotacao ? 'editar anotação' : 'nova anotação'}</h1>
        <p className="nova-anotacao__livro">{livro.titulo}</p>
      </header>

      <div className="nova-anotacao__area">
        <form className="formulario" onSubmit={enviar} noValidate>
          <div className="campo">
            <span className="label campo__rotulo">tipo</span>
            <div className="nova-anotacao__tipos">
              {TIPOS.map((tipo) => (
                <button key={tipo} type="button" className="tab" aria-pressed={campos.tipo === tipo} onClick={() => mudar({ tipo })}>
                  {tipo}
                </button>
              ))}
            </div>
          </div>

          <Campo rotulo="página" type="number" inputMode="numeric" min={0} value={campos.pagina} onChange={(e) => mudar({ pagina: e.target.value })} />

          <div className="campo">
            <label className="label campo__rotulo" htmlFor="texto-anotacao">{rotuloTexto}</label>
            <textarea
              id="texto-anotacao"
              className="input campo__texto"
              value={campos.texto}
              onChange={(e) => mudar({ texto: e.target.value })}
            />
            <p className="nova-anotacao__contador">{campos.texto.length} / {LIMITE_TEXTO_ANOTACAO}</p>
          </div>

          <div className="campo">
            <span className="label campo__rotulo">intensidade (opcional)</span>
            <Intensidade valor={campos.intensidade} aoMudar={(intensidade) => mudar({ intensidade })} />
          </div>

          {erros.length > 0 && (
            <ul role="alert" className="erro lista-erros">
              {erros.map((erro) => <li key={erro}>{erro}</li>)}
            </ul>
          )}
          <div className="dialogo__acoes">
            <Botao onClick={() => pedirSaida(voltarAoCaderno)}>cancelar</Botao>
            <Botao type="submit" variante="principal" disabled={salvando}>{salvando ? 'salvando…' : 'salvar anotação'}</Botao>
          </div>
        </form>

        <div className="nova-anotacao__previa">
          <FolhaAnotacao
            tipo={campos.tipo}
            pagina={Number.isNaN(paginaNumero) ? null : paginaNumero}
            texto={campos.texto}
            intensidade={campos.intensidade}
          />
        </div>
      </div>
    </>
  )
}
