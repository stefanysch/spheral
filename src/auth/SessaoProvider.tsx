import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type Estado = { sessao: Session | null; carregando: boolean }

const Contexto = createContext<Estado>({ sessao: null, carregando: true })

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ sessao: null, carregando: true })

  useEffect(() => {
    let ativo = true
    supabase.auth
      .getSession()
      .then(({ data }) => ativo && setEstado({ sessao: data.session, carregando: false }))
      .catch(() => ativo && setEstado({ sessao: null, carregando: false }))
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setEstado({ sessao, carregando: false })
    })
    return () => {
      ativo = false
      data.subscription.unsubscribe()
    }
  }, [])

  return <Contexto.Provider value={estado}>{children}</Contexto.Provider>
}

export function useSessao(): Estado {
  return useContext(Contexto)
}
