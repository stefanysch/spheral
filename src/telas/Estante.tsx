import { useState } from 'react'
import { sair } from '../auth/servico'
import { Botao } from '../components/Botao'

// provisória: troca pela estante de verdade na fatia 2
export function Estante() {
  const [erro, setErro] = useState('')

  async function aoSair() {
    setErro('')
    try {
      await sair()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'algo deu errado, tente de novo')
    }
  }

  return (
    <main className="estante bg-spheral">
      <h1 className="title">minha estante</h1>
      <Botao onClick={aoSair}>sair</Botao>
      {erro && <p role="alert" className="erro">{erro}</p>}
    </main>
  )
}
