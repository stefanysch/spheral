import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../src/lib/supabase', () => ({ supabase: {} }))
vi.mock('../src/livros/api', async (original) => ({
  ...(await original<typeof import('../src/livros/api')>()),
  buscarLivro: vi.fn(),
  atualizarLivro: vi.fn(),
}))
vi.mock('../src/anotacoes/api', () => ({
  criarAnotacao: vi.fn(),
  atualizarAnotacao: vi.fn(),
  buscarAnotacao: vi.fn(),
}))
vi.mock('../src/auth/servico', async (original) => ({
  ...(await original<typeof import('../src/auth/servico')>()),
  sair: vi.fn(),
}))

import { atualizarAnotacao, buscarAnotacao, criarAnotacao } from '../src/anotacoes/api'
import type { Anotacao } from '../src/anotacoes/tipos'
import { sair } from '../src/auth/servico'
import { atualizarLivro, buscarLivro } from '../src/livros/api'
import type { Livro } from '../src/livros/tipos'
import { NovaAnotacao } from '../src/telas/NovaAnotacao'

const buscarL = buscarLivro as unknown as Mock
const atualizarL = atualizarLivro as unknown as Mock
const criar = criarAnotacao as unknown as Mock
const atualizar = atualizarAnotacao as unknown as Mock
const buscarA = buscarAnotacao as unknown as Mock
const sairMock = sair as unknown as Mock

const DOM: Livro = {
  id: 'abc', titulo: 'dom casmurro', autoria: 'machado de assis', totalPaginas: 300, paginaAtual: 186,
  situacao: 'lendo', nota: 3.5, favorito: false, criadoEm: '2026-12-06T00:00:00Z', cadernoId: 'c1',
}

const NOTA: Anotacao = {
  id: 'n1', cadernoId: 'c1', tipo: 'trecho', pagina: 42, texto: 'um trecho', intensidade: 4,
  criadoEm: '2026-12-16T10:00:00Z', atualizadoEm: '2026-12-16T10:00:00Z',
}

const abrir = (caminho = '/livros/abc/anotar') =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/" element={<p>tela da estante</p>} />
        <Route path="/livros/:id" element={<p>tela do caderno</p>} />
        <Route path="/livros/:id/anotar" element={<NovaAnotacao />} />
        <Route path="/livros/:id/anotacoes/:notaId" element={<NovaAnotacao />} />
      </Routes>
    </MemoryRouter>,
  )

const campoTexto = () => screen.getByLabelText('texto') as HTMLTextAreaElement
const campoPagina = () => screen.getByLabelText('página') as HTMLInputElement
const digitar = (el: HTMLElement, valor: string) => fireEvent.change(el, { target: { value: valor } })

beforeEach(() => {
  sessionStorage.clear()
  buscarL.mockReset(); atualizarL.mockReset(); criar.mockReset(); atualizar.mockReset(); buscarA.mockReset(); sairMock.mockReset()
  buscarL.mockResolvedValue(DOM)
  criar.mockResolvedValue(NOTA)
  atualizar.mockResolvedValue(NOTA)
  buscarA.mockResolvedValue(NOTA)
})
afterEach(cleanup)

test('abrir mostra o formulário com a página atual do livro e sem intensidade marcada', async () => {
  abrir()
  await screen.findByRole('heading', { level: 1, name: 'nova anotação' })
  expect(campoPagina().value).toBe('186')
  expect(screen.getByRole('button', { name: 'trecho' }).getAttribute('aria-pressed')).toBe('true')
  for (const n of ['1', '2', '3', '4', '5']) {
    expect(screen.getByRole('button', { name: n }).getAttribute('aria-pressed')).toBe('false')
  }
  expect(screen.getByRole('link', { name: 'voltar para o caderno' })).toBeTruthy()
})

test('a prévia acompanha o que é digitado', async () => {
  abrir()
  await screen.findByLabelText('texto')
  expect(screen.getByText('sua anotação aparece aqui')).toBeTruthy()
  digitar(campoTexto(), 'capitu, no fundo')
  digitar(campoPagina(), '77')
  fireEvent.click(screen.getByRole('button', { name: 'anotação' }))
  fireEvent.click(screen.getByRole('button', { name: '4' }))
  expect(document.querySelector('.folha-anotacao__texto')?.textContent).toBe('capitu, no fundo')
  expect(screen.getByText('p. 77 · anotação')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'intensidade: 4 de 5' })).toBeTruthy()
})

test('salvar cria a anotação, volta ao caderno e não chama atualizarLivro', async () => {
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), '  um trecho bonito  ')
  fireEvent.click(screen.getByRole('button', { name: '5' }))
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  expect(await screen.findByText('tela do caderno')).toBeTruthy()
  expect(criar).toHaveBeenCalledWith('c1', { tipo: 'trecho', pagina: 186, texto: 'um trecho bonito', intensidade: 5 }, 300)
  expect(atualizarL).not.toHaveBeenCalled()
})

test('salvar sem marcar intensidade manda intensidade vazia', async () => {
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'x')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  await screen.findByText('tela do caderno')
  expect(criar.mock.calls[0][1].intensidade).toBeNull()
})

test('clique duplo em salvar manda um único pedido', async () => {
  let liberar: (n: Anotacao) => void = () => {}
  criar.mockReturnValue(new Promise<Anotacao>((ok) => { liberar = ok }))
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'x')
  const botao = screen.getByRole('button', { name: 'salvar anotação' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  expect(criar).toHaveBeenCalledTimes(1)
  expect((screen.getByRole('button', { name: 'salvando…' }) as HTMLButtonElement).disabled).toBe(true)
  liberar(NOTA)
  await screen.findByText('tela do caderno')
})

test('página acima do total é recusada com mensagem e não salva', async () => {
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'x')
  digitar(campoPagina(), '301')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  expect((await screen.findByRole('alert')).textContent).toContain('a página não pode passar do total do livro')
  expect(criar).not.toHaveBeenCalled()
})

test('texto vazio é recusado', async () => {
  abrir()
  await screen.findByLabelText('texto')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  expect((await screen.findByRole('alert')).textContent).toContain('o texto é obrigatório')
  expect(criar).not.toHaveBeenCalled()
})

test('erro do banco mostra o motivo e mantém o que foi digitado', async () => {
  criar.mockRejectedValue(new Error('você chegou ao limite de anotações'))
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'meu texto')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  expect((await screen.findByRole('alert')).textContent).toContain('você chegou ao limite de anotações')
  expect(campoTexto().value).toBe('meu texto')
  expect((screen.getByRole('button', { name: 'salvar anotação' }) as HTMLButtonElement).disabled).toBe(false)
})

test.each([
  ['o link voltar para o caderno', () => fireEvent.click(screen.getByRole('link', { name: 'voltar para o caderno' }))],
  ['cancelar', () => fireEvent.click(screen.getByRole('button', { name: 'cancelar' }))],
  ['o link da estante', () => fireEvent.click(screen.getByRole('link', { name: 'estante' }))],
])('%s com texto digitado pede "descartar o que você escreveu?"', async (_nome, acao) => {
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'não quero perder')
  acao()
  expect(await screen.findByRole('dialog', { name: 'descartar o que você escreveu?' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'continuar escrevendo' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(campoTexto().value).toBe('não quero perder')
  acao()
  fireEvent.click(await screen.findByRole('button', { name: 'descartar' }))
  expect(await screen.findByText(/^tela d/)).toBeTruthy()
  expect(sessionStorage.getItem('spheral:rascunho:abc')).toBeNull()
})

test('sair com texto digitado também pergunta antes', async () => {
  abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'não quero perder')
  fireEvent.click(screen.getByRole('button', { name: 'sair' }))
  expect(await screen.findByRole('dialog', { name: 'descartar o que você escreveu?' })).toBeTruthy()
  expect(sairMock).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'descartar' }))
  await waitFor(() => expect(sairMock).toHaveBeenCalledTimes(1))
})

test('sem nada digitado voltar sai direto', async () => {
  abrir()
  await screen.findByLabelText('texto')
  fireEvent.click(screen.getByRole('link', { name: 'voltar para o caderno' }))
  expect(await screen.findByText('tela do caderno')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('o texto digitado volta como rascunho ao reabrir a tela e some depois de salvar', async () => {
  const primeira = abrir()
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'rascunho importante')
  fireEvent.click(screen.getByRole('button', { name: '2' }))
  primeira.unmount()
  abrir()
  await screen.findByLabelText('texto')
  expect(campoTexto().value).toBe('rascunho importante')
  expect(screen.getByRole('button', { name: '2' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  await screen.findByText('tela do caderno')
  expect(sessionStorage.getItem('spheral:rascunho:abc')).toBeNull()
})

test('o aviso do navegador ao recarregar só aparece com texto digitado', async () => {
  abrir()
  await screen.findByLabelText('texto')
  const sem = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(sem)
  expect(sem.defaultPrevented).toBe(false)
  digitar(campoTexto(), 'algo')
  const com = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(com)
  expect(com.defaultPrevented).toBe(true)
})

test('livro inexistente mostra "livro não encontrado"', async () => {
  buscarL.mockResolvedValue(null)
  abrir()
  expect(await screen.findByText('livro não encontrado')).toBeTruthy()
})

test('palavra nova troca o rótulo do texto', async () => {
  abrir()
  await screen.findByLabelText('texto')
  fireEvent.click(screen.getByRole('button', { name: 'palavra nova' }))
  expect(screen.getByLabelText('palavra e significado')).toBeTruthy()
})

// ---- modo edição ----

test('editar: os campos vêm preenchidos', async () => {
  abrir('/livros/abc/anotacoes/n1')
  await screen.findByRole('heading', { level: 1, name: 'editar anotação' })
  expect(campoTexto().value).toBe('um trecho')
  expect(campoPagina().value).toBe('42')
  expect(screen.getByRole('button', { name: '4' }).getAttribute('aria-pressed')).toBe('true')
  expect(buscarA).toHaveBeenCalledWith('n1')
})

test('editar: salvar chama atualizarAnotacao e volta ao caderno', async () => {
  abrir('/livros/abc/anotacoes/n1')
  await screen.findByLabelText('texto')
  digitar(campoTexto(), 'trecho corrigido')
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  expect(await screen.findByText('tela do caderno')).toBeTruthy()
  expect(atualizar).toHaveBeenCalledWith('n1', { tipo: 'trecho', pagina: 42, texto: 'trecho corrigido', intensidade: 4 }, 300)
  expect(criar).not.toHaveBeenCalled()
})

test('editar: desmarcar a intensidade salva intensidade vazia', async () => {
  abrir('/livros/abc/anotacoes/n1')
  await screen.findByLabelText('texto')
  fireEvent.click(screen.getByRole('button', { name: '4' }))
  fireEvent.click(screen.getByRole('button', { name: 'salvar anotação' }))
  await screen.findByText('tela do caderno')
  expect(atualizar.mock.calls[0][1].intensidade).toBeNull()
})

test.each([
  ['inexistente', () => buscarA.mockResolvedValue(null)],
  ['de outro livro', () => buscarA.mockResolvedValue({ ...NOTA, cadernoId: 'outro-caderno' })],
])('editar: anotação %s mostra "anotação não encontrada"', async (_nome, preparar) => {
  preparar()
  abrir('/livros/abc/anotacoes/n1')
  expect(await screen.findByText('anotação não encontrada')).toBeTruthy()
})

test('editar sem mudar nada sai direto', async () => {
  abrir('/livros/abc/anotacoes/n1')
  await screen.findByLabelText('texto')
  fireEvent.click(screen.getByRole('button', { name: 'cancelar' }))
  expect(await screen.findByText('tela do caderno')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('editar não usa nem grava rascunho', async () => {
  sessionStorage.setItem('spheral:rascunho:abc', JSON.stringify({ tipo: 'teoria', pagina: '9', texto: 'lixo', intensidade: 1 }))
  abrir('/livros/abc/anotacoes/n1')
  await screen.findByLabelText('texto')
  expect(campoTexto().value).toBe('um trecho')
  digitar(campoTexto(), 'mudei')
  expect(JSON.parse(sessionStorage.getItem('spheral:rascunho:abc')!).texto).toBe('lixo')
})
