import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessao } from '../auth/SessaoProvider'
import { Logo } from '../components/Logo'

export function RotaPrivada({ children }: { children: ReactNode }) {
  const { sessao, carregando } = useSessao()
  if (carregando) {
    return (
      <main className="entrada bg-spheral">
        <Logo variante="vertical" largura={240} />
      </main>
    )
  }
  if (!sessao) return <Navigate to="/entrar" replace />
  return <>{children}</>
}
