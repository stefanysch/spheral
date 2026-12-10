import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { sair } from '../auth/servico'
import { Abas, type Aba } from '../components/Abas'
import { BarraLateral } from '../components/BarraLateral'
import { Botao } from '../components/Botao'
import { atualizarLivro, buscarLivro, type Mudancas } from '../livros/api'
import type { Livro } from '../livros/tipos'
import { FichaLivro } from './FichaLivro'

// "pessoal" é o bilhetinho do leitor
const TIPOS = ['trecho', 'emoção', 'teoria', 'palavra nova', 'pessoal']
const ABAS_TIPO: Aba[] = [{ id: 'todas', rotulo: 'todas', contagem: 0 }, ...TIPOS.map((t) => ({ id: t, rotulo: t, contagem: 0 }))]
const ABA_CADERNO: Aba[] = [{ id: 'anotacoes', rotulo: 'anotações' }]

type Estado = 'carregando' | 'pronto' | 'naoEncontrado' | 'erro'

export function Caderno() {
  const { id = '' } = useParams()
  const [livro, setLivro] = useState<Livro | null>(null)
  const [estado, setEstado] = useState<Estado>('carregando')
  const [erro, setErro] = useState('')
  const [tipo, setTipo] = useState('todas')
  const [erroSaida, setErroSaida] = useState('')
  const pedido = useRef(0)

  const carregar = useCallback(async () => {
    setEstado('carregando')
    try {
      const achado = await buscarLivro(id)
      setLivro(achado)
      setEstado(achado ? 'pronto' : 'naoEncontrado')
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')
      setEstado('erro')
    }
  }, [id])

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
      setErroSaida(falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')
    }
  }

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
            <FichaLivro livro={livro} aoMudar={mudar} />
            <div className="caderno__folha-area">
              <Abas rotulo="partes do caderno" abas={ABA_CADERNO} ativa="anotacoes" aoMudar={() => {}} />
              <div className="paper folha">
                <Abas rotulo="filtro por tipo de anotação" abas={ABAS_TIPO} ativa={tipo} aoMudar={setTipo} />
                <p className="folha__vazio">ainda sem anotações</p>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
