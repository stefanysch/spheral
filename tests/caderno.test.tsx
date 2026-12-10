import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../src/lib/supabase', () => ({ supabase: {} }))
vi.mock('../src/livros/api', async (original) => ({
  ...(await original<typeof import('../src/livros/api')>()),
  buscarLivro: vi.fn(),
  atualizarLivro: vi.fn(),
}))
vi.mock('../src/auth/servico', async (original) => ({
  ...(await original<typeof import('../src/auth/servico')>()),
  sair: vi.fn(),
}))

import { atualizarLivro, buscarLivro } from '../src/livros/api'
import type { Livro } from '../src/livros/tipos'
import { Caderno } from '../src/telas/Caderno'

const buscar = buscarLivro as unknown as Mock
const atualizar = atualizarLivro as unknown as Mock

const DOM: Livro = {
  id: 'abc', titulo: 'dom casmurro', autoria: 'machado de assis', totalPaginas: 300, paginaAtual: 186,
  situacao: 'lendo', nota: 3.5, favorito: false, criadoEm: '2026-12-06T00:00:00Z', cadernoId: 'c1',
}

const abrir = (caminho = '/livros/abc') =>
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/" element={<p>tela da estante</p>} />
        <Route path="/livros/:id" element={<Caderno />} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  buscar.mockReset()
  atualizar.mockReset()
  buscar.mockResolvedValue(DOM)
})
afterEach(cleanup)

test('abrir /livros/<id> mostra a ficha', async () => {
  abrir()
  expect(await screen.findByRole('heading', { level: 1, name: 'dom casmurro' })).toBeTruthy()
  expect(buscar).toHaveBeenCalledWith('abc')
  expect(screen.getByText('machado de assis')).toBeTruthy()
  expect(screen.getByText('p. 186 de 300 · 62%')).toBeTruthy()
  expect(screen.getByLabelText('situação').textContent).toBe('lendo')
  expect(screen.getByRole('group', { name: 'nota do livro: 3,5 de 5' })).toBeTruthy()
  expect(screen.getByRole('tab', { name: 'anotações' })).toBeTruthy()
  expect(screen.getByText('ainda sem anotações')).toBeTruthy()
  const tipos = within(screen.getByRole('tablist', { name: 'filtro por tipo de anotação' })).getAllByRole('tab')
  expect(tipos.map((t) => t.textContent)).toEqual(['todas · 0', 'trecho · 0', 'emoção · 0', 'teoria · 0', 'palavra nova · 0', 'pessoal · 0'])
})

test('id inexistente ou de outra pessoa mostra "livro não encontrado"', async () => {
  buscar.mockResolvedValue(null)
  abrir('/livros/zzz')
  expect(await screen.findByText('livro não encontrado')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'voltar para a estante' })).toBeTruthy()
})

test('falha ao carregar mostra o motivo e deixa tentar de novo', async () => {
  buscar.mockRejectedValueOnce(new Error('sem conexão'))
  abrir()
  expect(await screen.findByRole('alert')).toBeTruthy()
  buscar.mockResolvedValue(DOM)
  fireEvent.click(screen.getByRole('button', { name: 'tentar de novo' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'dom casmurro' })).toBeTruthy()
})

test('mudar a nota salva e atualiza as estrelas', async () => {
  atualizar.mockResolvedValue({ ...DOM, nota: 5 })
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('button', { name: '5 estrelas' }))
  await waitFor(() => expect(atualizar).toHaveBeenCalledWith('abc', { nota: 5 }))
  await waitFor(() => expect(screen.getByRole('button', { name: '5 estrelas' }).getAttribute('aria-pressed')).toBe('true'))
})

test('favoritar salva', async () => {
  atualizar.mockResolvedValue({ ...DOM, favorito: true })
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('button', { name: 'favoritar' }))
  await waitFor(() => expect(atualizar).toHaveBeenCalledWith('abc', { favorito: true }))
  expect(await screen.findByRole('button', { name: 'remover dos favoritos' })).toBeTruthy()
})

test('mudar a situação salva', async () => {
  atualizar.mockResolvedValue({ ...DOM, situacao: 'lido' })
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('combobox', { name: 'situação' }))
  fireEvent.click(screen.getByRole('option', { name: 'lido' }))
  await waitFor(() => expect(atualizar).toHaveBeenCalledWith('abc', { situacao: 'lido' }))
})

test('salvar a página atual atualiza o progresso', async () => {
  atualizar.mockResolvedValue({ ...DOM, paginaAtual: 150 })
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.change(screen.getByLabelText('parei na página'), { target: { value: '150' } })
  fireEvent.click(screen.getByRole('button', { name: 'marcar' }))
  await waitFor(() => expect(atualizar).toHaveBeenCalledWith('abc', { paginaAtual: 150 }))
  expect(await screen.findByText('p. 150 de 300 · 50%')).toBeTruthy()
})

test('página atual acima do total é recusada com mensagem', async () => {
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.change(screen.getByLabelText('parei na página'), { target: { value: '301' } })
  fireEvent.click(screen.getByRole('button', { name: 'marcar' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/página atual/)
  expect(atualizar).not.toHaveBeenCalled()
  expect(screen.getByText('p. 186 de 300 · 62%')).toBeTruthy()
})

test('erro ao salvar mostra o motivo e mantém a ficha', async () => {
  atualizar.mockRejectedValue(new Error('sem conexão'))
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('button', { name: '5 estrelas' }))
  expect((await screen.findByRole('alert')).textContent).toBe('sem conexão')
  expect(screen.getByRole('group', { name: 'nota do livro: 3,5 de 5' })).toBeTruthy()
})

test('voltar leva para a estante', async () => {
  abrir()
  await screen.findByRole('heading', { level: 1 })
  const ficha = screen.getByRole('main')
  fireEvent.click(within(ficha).getByRole('link', { name: 'voltar para a estante' }))
  expect(await screen.findByText('tela da estante')).toBeTruthy()
})

test('dois cliques seguidos na mesma estrela dão meia, mesmo antes de o banco responder', async () => {
  atualizar.mockReturnValue(new Promise(() => {}))
  abrir()
  await screen.findByRole('heading', { level: 1 })
  fireEvent.click(screen.getByRole('button', { name: '5 estrelas' }))
  fireEvent.click(screen.getByRole('button', { name: '5 estrelas' }))
  expect(atualizar.mock.calls.map((c) => c[1])).toEqual([{ nota: 5 }, { nota: 4.5 }])
  expect(screen.getByRole('group', { name: 'nota do livro: 4,5 de 5' })).toBeTruthy()
})

const situacao = (opcao: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: 'situação' }))
  fireEvent.click(screen.getByRole('option', { name: opcao }))
}

test('mudar para relendo zera a página, no banco e no campo', async () => {
  atualizar.mockResolvedValue({ ...DOM, situacao: 'relendo', paginaAtual: 0 })
  abrir()
  await screen.findByRole('heading', { level: 1 })
  situacao('relendo')
  await waitFor(() => expect(atualizar).toHaveBeenCalledWith('abc', { situacao: 'relendo', paginaAtual: 0 }))
  expect(await screen.findByText('p. 0 de 300 · 0%')).toBeTruthy()
  expect((screen.getByLabelText('parei na página') as HTMLInputElement).value).toBe('0')
})

test('se o banco recusar o relendo, a página volta ao que era, também no campo', async () => {
  atualizar.mockRejectedValue(new Error('sem conexão'))
  abrir()
  await screen.findByRole('heading', { level: 1 })
  situacao('relendo')
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByText('p. 186 de 300 · 62%')).toBeTruthy()
  expect((screen.getByLabelText('parei na página') as HTMLInputElement).value).toBe('186')
})
