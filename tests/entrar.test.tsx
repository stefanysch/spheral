import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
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
import { SessaoProvider } from '../src/auth/SessaoProvider'
import { App } from '../src/App'

const auth = supabase.auth as unknown as Record<string, Mock>
const sessaoFalsa = { user: { email: 'leitora@exemplo.com' } } as Session
let emitir: (evento: string, sessao: Session | null) => void

function prepararSessao(inicial: Session | null) {
  auth.getSession.mockResolvedValue({ data: { session: inicial }, error: null })
  auth.onAuthStateChange.mockImplementation((chamada) => {
    emitir = chamada
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  auth.signOut.mockImplementation(async () => {
    emitir('SIGNED_OUT', null)
    return { error: null }
  })
}

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <SessaoProvider><App /></SessaoProvider>
    </MemoryRouter>,
  )
}

function preencher(email: string, senha: string) {
  fireEvent.change(screen.getByLabelText('e-mail'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('senha'), { target: { value: senha } })
}

beforeEach(() => {
  Object.values(auth).forEach((funcao) => funcao.mockReset())
})
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

test('sem sessão, a estante redireciona para a tela de entrar', async () => {
  prepararSessao(null)
  abrir('/')
  expect(await screen.findByRole('heading', { name: 'entrar' })).toBeTruthy()
})

test('com sessão, a tela de entrar redireciona para a estante', async () => {
  prepararSessao(sessaoFalsa)
  abrir('/entrar')
  expect(await screen.findByRole('heading', { name: 'minha estante' })).toBeTruthy()
})

test('enquanto checa a sessão, não mostra o formulário', async () => {
  prepararSessao(null)
  auth.getSession.mockReturnValue(new Promise(() => {}))
  const { container } = abrir('/')
  expect(screen.queryByLabelText('e-mail')).toBeNull()
  expect(screen.queryByRole('heading', { name: 'entrar' })).toBeNull()
  expect(container.querySelector('svg.logo')).toBeTruthy()
})

test('entrar com e-mail e senha chama o supabase e vai para a estante', async () => {
  prepararSessao(null)
  auth.signInWithPassword.mockImplementation(async () => {
    emitir('SIGNED_IN', sessaoFalsa)
    return { data: {}, error: null }
  })
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  preencher('leitora@exemplo.com', 'segredo123')
  fireEvent.click(screen.getByRole('button', { name: 'entrar' }))
  expect(await screen.findByRole('heading', { name: 'minha estante' })).toBeTruthy()
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'leitora@exemplo.com', password: 'segredo123' })
})

test('senha errada mostra a mensagem e deixa tentar de novo', async () => {
  prepararSessao(null)
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  preencher('leitora@exemplo.com', 'errada')
  fireEvent.click(screen.getByRole('button', { name: 'entrar' }))
  expect((await screen.findByRole('alert')).textContent).toBe('e-mail ou senha incorretos')
  expect((screen.getByRole('button', { name: 'entrar' }) as HTMLButtonElement).disabled).toBe(false)
})

test('e-mail inexistente mostra a mesma mensagem da senha errada', async () => {
  prepararSessao(null)
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } })
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  preencher('ninguem@exemplo.com', 'qualquer1')
  fireEvent.click(screen.getByRole('button', { name: 'entrar' }))
  expect((await screen.findByRole('alert')).textContent).toBe('e-mail ou senha incorretos')
})

test('campos vazios não enviam e pedem o preenchimento', async () => {
  prepararSessao(null)
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  fireEvent.click(screen.getByRole('button', { name: 'entrar' }))
  expect((await screen.findByRole('alert')).textContent).toBe('preencha e-mail e senha')
  expect(auth.signInWithPassword).not.toHaveBeenCalled()
})

test('clique duplo em entrar envia uma vez só', async () => {
  prepararSessao(null)
  auth.signInWithPassword.mockReturnValue(new Promise(() => {}))
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  preencher('leitora@exemplo.com', 'segredo123')
  const botao = screen.getByRole('button', { name: 'entrar' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  await waitFor(() => expect(screen.getByRole('button', { name: 'entrando…' })).toBeTruthy())
  expect((screen.getByRole('button', { name: 'entrando…' }) as HTMLButtonElement).disabled).toBe(true)
  expect(auth.signInWithPassword).toHaveBeenCalledTimes(1)
})

test('criar conta fica escondido quando o cadastro é fechado com VITE_CADASTRO_ABERTO=false', async () => {
  vi.stubEnv('VITE_CADASTRO_ABERTO', 'false')
  prepararSessao(null)
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  expect(screen.queryByRole('button', { name: 'criar conta' })).toBeNull()
})

test('criar conta aparece por padrão e pede confirmação do e-mail', async () => {
  prepararSessao(null)
  auth.signUp.mockResolvedValue({ data: { session: null, user: {} }, error: null })
  abrir('/entrar')
  await screen.findByRole('heading', { name: 'entrar' })
  fireEvent.click(screen.getByRole('button', { name: 'criar conta' }))
  expect(screen.getByRole('heading', { name: 'criar conta' })).toBeTruthy()
  preencher('nova@exemplo.com', 'segredo123')
  fireEvent.click(screen.getByRole('button', { name: 'criar conta' }))
  expect((await screen.findByRole('status')).textContent).toBe('confira seu e-mail para confirmar a conta')
  expect(auth.signUp).toHaveBeenCalledWith({ email: 'nova@exemplo.com', password: 'segredo123', options: { emailRedirectTo: window.location.origin } })
})

test('sair na estante volta para a tela de entrar', async () => {
  prepararSessao(sessaoFalsa)
  abrir('/')
  fireEvent.click(await screen.findByRole('button', { name: 'sair' }))
  expect(await screen.findByRole('heading', { name: 'entrar' })).toBeTruthy()
  expect(auth.signOut).toHaveBeenCalledOnce()
})
