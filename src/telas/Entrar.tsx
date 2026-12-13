import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { criarConta, entrar } from '../auth/servico'
import { useSessao } from '../auth/SessaoProvider'
import { Botao } from '../components/Botao'
import { Campo } from '../components/Campo'
import { Cartao } from '../components/Cartao'
import { Logo } from '../components/Logo'

export function Entrar() {
  const { sessao } = useSessao()
  const [modo, setModo] = useState<'entrar' | 'criar conta'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  // o cadastro é aberto; para fechar a tela de criar conta, use VITE_CADASTRO_ABERTO=false
  const cadastroAberto = import.meta.env.VITE_CADASTRO_ABERTO !== 'false'

  if (sessao) return <Navigate to="/" replace />

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (enviando) return
    setErro('')
    setAviso('')
    if (!email.trim() || !senha) {
      setErro('preencha e-mail e senha')
      return
    }
    setEnviando(true)
    try {
      if (modo === 'entrar') {
        await entrar(email.trim(), senha)
      } else {
        const { precisaConfirmar } = await criarConta(email.trim(), senha)
        if (precisaConfirmar) setAviso('confira seu e-mail para confirmar a conta')
      }
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')
    } finally {
      setEnviando(false)
    }
  }

  function trocarModo() {
    setModo(modo === 'entrar' ? 'criar conta' : 'entrar')
    setErro('')
    setAviso('')
  }

  return (
    <main className="entrada bg-spheral">
      <Logo variante="vertical" largura={240} />
      <Cartao costura className="entrada__cartao">
        <h1 className="title entrada__titulo">{modo}</h1>
        <form className="formulario" onSubmit={enviar} noValidate>
          <Campo rotulo="e-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo
            rotulo="senha"
            type="password"
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          {erro && <p role="alert" className="erro">{erro}</p>}
          {aviso && <p role="status" className="aviso">{aviso}</p>}
          <Botao type="submit" variante="principal" disabled={enviando}>
            {enviando ? `${modo === 'entrar' ? 'entrando' : 'criando'}…` : modo}
          </Botao>
        </form>
        {cadastroAberto && (
          <Botao onClick={trocarModo}>{modo === 'entrar' ? 'criar conta' : 'já tenho conta'}</Botao>
        )}
      </Cartao>
    </main>
  )
}
