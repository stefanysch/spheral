import { useState, type FormEvent } from 'react'
import { Botao } from '../components/Botao'
import { Campo } from '../components/Campo'
import { Seletor } from '../components/Seletor'
import { LIMITE_TEXTO, validarLivro } from '../livros/regras'
import { SITUACOES, type Livro, type NovoLivro, type Situacao } from '../livros/tipos'

type Props = {
  livro?: Livro
  aoSalvar: (dados: NovoLivro) => Promise<void>
  aoCancelar: () => void
}

export function FormularioLivro({ livro, aoSalvar, aoCancelar }: Props) {
  const [titulo, setTitulo] = useState(livro?.titulo ?? '')
  const [autoria, setAutoria] = useState(livro?.autoria ?? '')
  const [total, setTotal] = useState(livro ? String(livro.totalPaginas) : '')
  const [pagina, setPagina] = useState(livro ? String(livro.paginaAtual) : '')
  const [situacao, setSituacao] = useState<Situacao>(livro?.situacao ?? 'quero ler')
  const [erros, setErros] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (enviando) return
    const dados: NovoLivro = {
      titulo: titulo.trim(),
      totalPaginas: total.trim() === '' ? NaN : Number(total),
      // livro novo sem página começa do zero; na edição, campo vazio é erro (não apaga o progresso)
      paginaAtual: pagina.trim() === '' ? (livro ? NaN : 0) : Number(pagina),
      situacao,
      ...(autoria.trim() ? { autoria: autoria.trim() } : {}),
    }
    const invalidos = validarLivro(dados)
    if (invalidos.length) {
      setErros(invalidos)
      return
    }
    setErros([])
    setEnviando(true)
    try {
      await aoSalvar(dados)
    } catch (falha) {
      const mensagens = (falha as { mensagens?: string[] }).mensagens
      setErros(mensagens ?? [falha instanceof Error ? falha.message : 'algo deu errado, tente de novo'])
      setEnviando(false)
    }
  }

  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <Campo rotulo="título" maxLength={LIMITE_TEXTO} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <Campo rotulo="autoria" maxLength={LIMITE_TEXTO} value={autoria} onChange={(e) => setAutoria(e.target.value)} />
      <div className="formulario__par">
        <Campo rotulo="total de páginas" type="number" inputMode="numeric" min={1} value={total} onChange={(e) => setTotal(e.target.value)} />
        <Campo rotulo="parei na página" type="number" inputMode="numeric" min={0} value={pagina} onChange={(e) => setPagina(e.target.value)} />
      </div>
      <Seletor rotulo="situação" opcoes={[...SITUACOES]} valor={situacao} aoMudar={(nova) => {
          setSituacao(nova as Situacao)
          // releitura começa do zero
          if (livro && nova === 'relendo') setPagina('0')
        }} />
      {erros.length > 0 && (
        <ul role="alert" className="erro lista-erros">
          {erros.map((erro) => <li key={erro}>{erro}</li>)}
        </ul>
      )}
      <div className="dialogo__acoes">
        <Botao onClick={aoCancelar}>cancelar</Botao>
        <Botao type="submit" variante="principal" disabled={enviando}>{enviando ? 'salvando…' : 'salvar'}</Botao>
      </div>
    </form>
  )
}
