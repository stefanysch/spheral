import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../src/lib/supabase', () => ({ supabase: {} }))
vi.mock('../src/livros/api', async (original) => ({
  ...(await original<typeof import('../src/livros/api')>()),
  buscarLivro: vi.fn(),
  atualizarLivro: vi.fn(),
}))
vi.mock('../src/anotacoes/api', () => ({
  listarAnotacoes: vi.fn(),
  excluirAnotacao: vi.fn(),
}))
vi.mock('../src/auth/servico', async (original) => ({
  ...(await original<typeof import('../src/auth/servico')>()),
  sair: vi.fn(),
}))

import { excluirAnotacao, listarAnotacoes } from '../src/anotacoes/api'
import type { Anotacao } from '../src/anotacoes/tipos'
import { atualizarLivro, buscarLivro } from '../src/livros/api'
import type { Livro } from '../src/livros/tipos'
import { Caderno } from '../src/telas/Caderno'

const buscar = buscarLivro as unknown as Mock
const atualizar = atualizarLivro as unknown as Mock
const listar = listarAnotacoes as unknown as Mock
const excluir = excluirAnotacao as unknown as Mock

const nota = (id: string, extra: Partial<Anotacao> = {}): Anotacao => ({
  id, cadernoId: 'c1', tipo: 'trecho', pagina: 10, texto: `texto ${id}`, intensidade: 3,
  criadoEm: '2026-12-16T10:00:00Z', atualizadoEm: '2026-12-16T10:00:00Z', ...extra,
})
const TRES = [
  nota('b', { tipo: 'palavra nova', pagina: 50, intensidade: 5 }),
  nota('a', { tipo: 'trecho', pagina: 10, intensidade: 3 }),
  nota('c', { tipo: 'trecho', pagina: 90, intensidade: 5 }),
]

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
        <Route path="/livros/:id/anotar" element={<p>tela de nova anotação</p>} />
        <Route path="/livros/:id/anotacoes/:notaId" element={<p>tela de editar anotação</p>} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  buscar.mockReset()
  atualizar.mockReset()
  listar.mockReset()
  excluir.mockReset()
  buscar.mockResolvedValue(DOM)
  listar.mockResolvedValue([])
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
  expect(tipos.map((t) => t.textContent)).toEqual(['todas · 0', 'trecho · 0', 'anotação · 0', 'palavra nova · 0'])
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

// ---- anotações no caderno ----

const abas = (nome: string) => within(screen.getByRole('tablist', { name: nome })).getAllByRole('tab').map((a) => a.textContent)
const abaTipo = (nome: string) => within(screen.getByRole('tablist', { name: 'filtro por tipo de anotação' })).getByRole('tab', { name: new RegExp(`^${nome}`) })
const abaIntensidade = (n: string) => within(screen.getByRole('tablist', { name: 'filtro por intensidade' })).getByRole('tab', { name: n })
const textosDaLista = () => Array.from(document.querySelectorAll('.folha-anotacao__texto')).map((e) => e.textContent)

test('a ficha mostra a contagem real de anotações e não tem mais média de intensidade', async () => {
  listar.mockResolvedValue(TRES)
  abrir()
  await screen.findByText('texto a')
  const ficha = screen.getByRole('region', { name: 'ficha do livro' })
  expect(within(ficha).getByText('3').nextElementSibling?.textContent).toBe('anotações')
  expect(within(ficha).queryByText('intensidade média')).toBeNull()
})

test('sem anotações a ficha mostra 0', async () => {
  abrir()
  await screen.findByText('ainda sem anotações')
  const ficha = screen.getByRole('region', { name: 'ficha do livro' })
  expect(within(ficha).getByText('0').nextElementSibling?.textContent).toBe('anotações')
})

test('as abas de tipo são todas, trecho, anotação e palavra nova, com contagem', async () => {
  listar.mockResolvedValue(TRES)
  abrir()
  await screen.findByText('texto a')
  expect(abas('filtro por tipo de anotação')).toEqual(['todas · 3', 'trecho · 2', 'anotação · 0', 'palavra nova · 1'])
  expect(listar).toHaveBeenCalledWith('c1')
})

test('lista as anotações ordenadas, cada uma com "p. N · tipo", texto e intensidade', async () => {
  listar.mockResolvedValue([TRES[2], TRES[0], TRES[1]])
  abrir()
  await screen.findByText('texto a')
  expect(textosDaLista()).toEqual(['texto a', 'texto b', 'texto c'])
  expect(screen.getByText('p. 10 · trecho')).toBeTruthy()
  expect(screen.getByText('p. 50 · palavra nova')).toBeTruthy()
  expect(screen.getAllByRole('img', { name: 'intensidade: 5 de 5' })).toHaveLength(2)
})

test('filtrar por tipo e por intensidade mostra só as combinações', async () => {
  listar.mockResolvedValue(TRES)
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(abaTipo('trecho'))
  expect(textosDaLista()).toEqual(['texto a', 'texto c'])
  fireEvent.click(abaIntensidade('5'))
  expect(textosDaLista()).toEqual(['texto c'])
  fireEvent.click(abaTipo('todas'))
  expect(textosDaLista()).toEqual(['texto b', 'texto c'])
})

test('as contagens dos tipos não mudam com o filtro de intensidade', async () => {
  listar.mockResolvedValue(TRES)
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(abaIntensidade('3'))
  expect(abas('filtro por tipo de anotação')).toEqual(['todas · 3', 'trecho · 2', 'anotação · 0', 'palavra nova · 1'])
})

test('filtro sem resultado mostra "nenhuma anotação aqui"', async () => {
  listar.mockResolvedValue(TRES)
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(abaTipo('anotação'))
  expect(screen.getByText('nenhuma anotação aqui')).toBeTruthy()
  expect(screen.queryByText('ainda sem anotações')).toBeNull()
})

test('anotações sem intensidade aparecem em "todas" e não nos filtros de 1 a 5', async () => {
  listar.mockResolvedValue([nota('x', { intensidade: null }), nota('y', { pagina: 20, intensidade: 2 })])
  abrir()
  await screen.findByText('texto x')
  expect(textosDaLista()).toEqual(['texto x', 'texto y'])
  fireEvent.click(abaIntensidade('2'))
  expect(textosDaLista()).toEqual(['texto y'])
})

test('o link "+ nova anotação" leva a /livros/<id>/anotar', async () => {
  abrir()
  await screen.findByText('ainda sem anotações')
  fireEvent.click(screen.getByRole('link', { name: '+ nova anotação' }))
  expect(await screen.findByText('tela de nova anotação')).toBeTruthy()
})

test('editar leva a /livros/<id>/anotacoes/<notaId>', async () => {
  listar.mockResolvedValue([nota('a')])
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(screen.getByRole('link', { name: 'editar' }))
  expect(await screen.findByText('tela de editar anotação')).toBeTruthy()
})

test('excluir pede confirmação, só apaga ao confirmar e atualiza lista e contagens', async () => {
  listar.mockResolvedValue(TRES)
  excluir.mockResolvedValue(undefined)
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(screen.getAllByRole('button', { name: 'excluir' })[0])
  expect(screen.getByRole('dialog', { name: 'excluir anotação?' })).toBeTruthy()
  expect(excluir).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'cancelar' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(excluir).not.toHaveBeenCalled()

  fireEvent.click(screen.getAllByRole('button', { name: 'excluir' })[0])
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'excluir' }))
  await waitFor(() => expect(screen.queryByText('texto a')).toBeNull())
  expect(excluir).toHaveBeenCalledWith('a')
  expect(abas('filtro por tipo de anotação')).toEqual(['todas · 2', 'trecho · 1', 'anotação · 0', 'palavra nova · 1'])
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('erro ao excluir mostra o motivo e mantém a anotação', async () => {
  listar.mockResolvedValue([nota('a')])
  excluir.mockRejectedValue(new Error('anotação não encontrada'))
  abrir()
  await screen.findByText('texto a')
  fireEvent.click(screen.getByRole('button', { name: 'excluir' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'excluir' }))
  expect((await screen.findByRole('alert')).textContent).toContain('anotação não encontrada')
  expect(screen.getByText('texto a')).toBeTruthy()
})

test('falha ao carregar as anotações mostra o motivo e "tentar de novo"', async () => {
  listar.mockRejectedValueOnce(new Error('sem conexão com a internet'))
  abrir()
  expect((await screen.findByRole('alert')).textContent).toContain('sem conexão com a internet')
  listar.mockResolvedValue([nota('a')])
  fireEvent.click(screen.getByRole('button', { name: 'tentar de novo' }))
  expect(await screen.findByText('texto a')).toBeTruthy()
})
