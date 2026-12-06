export type Configuracao = { url: string; chave: string }

export function lerConfiguracao(env: Record<string, string | undefined>): Configuracao {
  const url = env.VITE_SUPABASE_URL?.trim()
  const chave = env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !chave) throw new Error('faltam as chaves do supabase no arquivo .env')
  return { url, chave }
}
