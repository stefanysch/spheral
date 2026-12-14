import { supabase } from '../lib/supabase'

type ErroSupabase = { code?: string; message?: string; name?: string; status?: number }

const MENSAGENS: Record<string, string> = {
  invalid_credentials: 'e-mail ou senha incorretos',
  weak_password: 'a senha precisa ter pelo menos 6 caracteres',
  user_already_exists: 'este e-mail já tem conta',
  email_exists: 'este e-mail já tem conta',
  email_not_confirmed: 'confirme seu e-mail antes de entrar',
  signup_disabled: 'o cadastro está fechado',
  over_request_rate_limit: 'muitas tentativas, espere um pouco',
  over_email_send_rate_limit: 'o envio de e-mails atingiu o limite, tente mais tarde',
  email_address_not_authorized: 'ainda não é possível enviar e-mail para esse endereço',
}

const SEM_CONEXAO = 'sem conexão, tente de novo'
const GENERICA = 'algo deu errado, tente de novo'

export function traduzirErro(erro: unknown): string {
  if (typeof erro !== 'object' || erro === null) return GENERICA
  const { code, message = '', name, status } = erro as ErroSupabase
  if (code && MENSAGENS[code]) return MENSAGENS[code]
  if (status === 429) return MENSAGENS.over_request_rate_limit
  if (/invalid login credentials/i.test(message)) return MENSAGENS.invalid_credentials
  if (/at least \d+ characters/i.test(message)) return MENSAGENS.weak_password
  if (/already registered/i.test(message)) return MENSAGENS.user_already_exists
  if (erro instanceof TypeError || name === 'AuthRetryableFetchError' || /failed to fetch|network|fetch failed/i.test(message)) {
    return SEM_CONEXAO
  }
  return GENERICA
}

async function executar<R extends { error: unknown }>(pedido: () => PromiseLike<R>): Promise<R> {
  let resposta: R
  try {
    resposta = await pedido()
  } catch (erro) {
    throw new Error(traduzirErro(erro))
  }
  if (resposta.error) throw new Error(traduzirErro(resposta.error))
  return resposta
}

export async function entrar(email: string, senha: string): Promise<void> {
  await executar(() => supabase.auth.signInWithPassword({ email, password: senha }))
}

export async function criarConta(email: string, senha: string): Promise<{ precisaConfirmar: boolean }> {
  const { data } = await executar(() => supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: window.location.origin } }))
  return { precisaConfirmar: !data.session }
}

export async function sair(): Promise<void> {
  await executar(() => supabase.auth.signOut())
}
