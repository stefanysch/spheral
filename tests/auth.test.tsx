import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { Session } from '@supabase/supabase-js'

vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
    },
  },
}))

import { supabase } from '../src/lib/supabase'
import { criarConta, entrar, sair, traduzirErro } from '../src/auth/servico'
import { SessaoProvider, useSessao } from '../src/auth/SessaoProvider'

const auth = supabase.auth as unknown as Record<string, Mock>
const sessaoFalsa = { user: { email: 'leitora@exemplo.com' } } as Session

beforeEach(() => {
  Object.values(auth).forEach((funcao) => funcao.mockReset())
})
afterEach(cleanup)

test.each([
  [{ code: 'invalid_credentials', message: 'Invalid login credentials' }, 'e-mail ou senha incorretos'],
  [{ message: 'Invalid login credentials' }, 'e-mail ou senha incorretos'],
  [{ code: 'weak_password', message: 'Password should be at least 6 characters.' }, 'a senha precisa ter pelo menos 6 caracteres'],
  [{ code: 'user_already_exists', message: 'User already registered' }, 'este e-mail já tem conta'],
  [{ code: 'email_not_confirmed', message: 'Email not confirmed' }, 'confirme seu e-mail antes de entrar'],
  [{ code: 'signup_disabled', message: 'Signups not allowed for this instance' }, 'o cadastro está fechado'],
  [{ status: 429, message: 'Too many requests' }, 'muitas tentativas, espere um pouco'],
  [new TypeError('Failed to fetch'), 'sem conexão, tente de novo'],
  [{ name: 'AuthRetryableFetchError', message: 'fetch failed' }, 'sem conexão, tente de novo'],
  [{ message: 'algo que ninguém previu' }, 'algo deu errado, tente de novo'],
  [undefined, 'algo deu errado, tente de novo'],
])('traduzirErro %j vira "%s"', (erro, mensagem) => {
  expect(traduzirErro(erro)).toBe(mensagem)
})

test('traduzirErro devolve sempre texto começando em minúscula', () => {
  for (const erro of [{ code: 'invalid_credentials' }, new TypeError('Failed to fetch'), 'x', null]) {
    const texto = traduzirErro(erro)
    expect(texto[0]).toBe(texto[0].toLowerCase())
  }
})

test('entrar chama o supabase com e-mail e senha', async () => {
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: null })
  await entrar('leitora@exemplo.com', 'segredo123')
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'leitora@exemplo.com', password: 'segredo123' })
})

test('entrar com erro lança a mensagem traduzida', async () => {
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
  await expect(entrar('a@b.com', 'errada')).rejects.toThrow('e-mail ou senha incorretos')
})

test('entrar com a rede fora lança "sem conexão"', async () => {
  auth.signInWithPassword.mockRejectedValue(new TypeError('Failed to fetch'))
  await expect(entrar('a@b.com', 'segredo123')).rejects.toThrow('sem conexão, tente de novo')
})

test('criarConta sem sessão devolvida pede confirmação do e-mail', async () => {
  auth.signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null })
  expect(await criarConta('a@b.com', 'segredo123')).toEqual({ precisaConfirmar: true })
})

test('criarConta com sessão devolvida não pede confirmação', async () => {
  auth.signUp.mockResolvedValue({ data: { session: sessaoFalsa, user: {} }, error: null })
  expect(await criarConta('a@b.com', 'segredo123')).toEqual({ precisaConfirmar: false })
})

test('criarConta com erro lança a mensagem traduzida', async () => {
  auth.signUp.mockResolvedValue({ data: {}, error: { code: 'signup_disabled', message: 'Signups not allowed' } })
  await expect(criarConta('a@b.com', 'segredo123')).rejects.toThrow('o cadastro está fechado')
})

test('sair chama signOut e traduz o erro', async () => {
  auth.signOut.mockResolvedValue({ error: null })
  await sair()
  expect(auth.signOut).toHaveBeenCalledOnce()
  auth.signOut.mockResolvedValue({ error: new TypeError('Failed to fetch') })
  await expect(sair()).rejects.toThrow('sem conexão, tente de novo')
})

function Sonda() {
  const { sessao, carregando } = useSessao()
  if (carregando) return <p>carregando</p>
  return <p>{sessao ? `logada: ${sessao.user.email}` : 'sem sessão'}</p>
}

function prepararSessao(inicial: Session | null) {
  let aoMudar: (evento: string, sessao: Session | null) => void = () => {}
  const cancelar = vi.fn()
  auth.getSession.mockResolvedValue({ data: { session: inicial }, error: null })
  auth.onAuthStateChange.mockImplementation((chamada) => {
    aoMudar = chamada
    return { data: { subscription: { unsubscribe: cancelar } } }
  })
  return { emitir: (evento: string, sessao: Session | null) => aoMudar(evento, sessao), cancelar }
}

test('useSessao começa carregando e depois mostra a sessão que já existia', async () => {
  prepararSessao(sessaoFalsa)
  render(<SessaoProvider><Sonda /></SessaoProvider>)
  expect(screen.getByText('carregando')).toBeTruthy()
  expect(await screen.findByText('logada: leitora@exemplo.com')).toBeTruthy()
})

test('useSessao sem sessão guardada mostra "sem sessão" só depois de checar', async () => {
  prepararSessao(null)
  render(<SessaoProvider><Sonda /></SessaoProvider>)
  expect(screen.queryByText('sem sessão')).toBeNull()
  expect(await screen.findByText('sem sessão')).toBeTruthy()
})

test('useSessao reage a entrar e sair', async () => {
  const { emitir } = prepararSessao(null)
  render(<SessaoProvider><Sonda /></SessaoProvider>)
  await screen.findByText('sem sessão')
  act(() => emitir('SIGNED_IN', sessaoFalsa))
  expect(screen.getByText('logada: leitora@exemplo.com')).toBeTruthy()
  act(() => emitir('SIGNED_OUT', null))
  expect(screen.getByText('sem sessão')).toBeTruthy()
})

test('useSessao não fica carregando para sempre se a checagem falhar', async () => {
  prepararSessao(null)
  auth.getSession.mockRejectedValue(new TypeError('Failed to fetch'))
  render(<SessaoProvider><Sonda /></SessaoProvider>)
  expect(await screen.findByText('sem sessão')).toBeTruthy()
})

test('useSessao cancela a assinatura ao desmontar', async () => {
  const { cancelar } = prepararSessao(null)
  const { unmount } = render(<SessaoProvider><Sonda /></SessaoProvider>)
  await screen.findByText('sem sessão')
  unmount()
  expect(cancelar).toHaveBeenCalledOnce()
})

test('criarConta manda o link de confirmação voltar para o endereço do próprio site', async () => {
  auth.signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null })
  await criarConta('a@b.com', 'segredo123')
  expect(auth.signUp).toHaveBeenCalledWith({ email: 'a@b.com', password: 'segredo123', options: { emailRedirectTo: window.location.origin } })
})

test.each([
  ['over_email_send_rate_limit', 'o envio de e-mails atingiu o limite, tente mais tarde'],
  ['email_address_not_authorized', 'ainda não é possível enviar e-mail para esse endereço'],
])('traduzirErro explica %s', (code, mensagem) => {
  expect(traduzirErro({ code, status: 429 })).toBe(mensagem)
})
