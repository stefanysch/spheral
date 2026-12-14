import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../src/lib/supabase', () => ({ supabase: {} }))
vi.mock('../src/livros/api', async (original) => ({
  ...(await original<typeof import('../src/livros/api')>()),
  listarLivros: vi.fn(),
  criarLivro: vi.fn(),
  atualizarLivro: vi.fn(),
  excluirLivro: vi.fn(),
}))
vi.mock('../src/auth/servico', async (original) => ({
  ...(await original<typeof import('../src/auth/servico')>()),
  sair: vi.fn(),
}))

import { sair } from '../src/auth/servico'
import { atualizarLivro, criarLivro, excluirLivro, listarLivros } from '../src/livros/api'
import type { Livro } from '../src/livros/tipos'
import { Estante } from '../src/telas/Estante'

const listar = listarLivros as unknown as Mock
const criar = criarLivro as unknown as Mock
const atualizar = atualizarLivro as unknown as Mock
const excluir = excluirLivro as unknown as Mock

let contador = 0
const L = (extra: Partial<Livro>): Livro => ({
  id: `id-${++contador}`, titulo: 't', autoria: null, totalPaginas: 300, paginaAtual: 0, situacao: 'quero ler',
  nota: 0, favorito: false, criadoEm: '2026-12-06T00:00:00Z', cadernoId: 'c', ...extra,
})

const dom = L({ titulo: 'dom casmurro', autoria: 'machado de assis', situacao: 'lendo', paginaAtual: 186, nota: 3.5, favorito: true })
const cortico = L({ titulo: 'o cortiço', autoria: 'aluísio azevedo', situacao: 'lido', paginaAtual: 300, nota: 5 })
const memorias = L({ titulo: 'memórias póstumas', autoria: 'machado de assis', situacao: 'lendo', nota: 4, favorito: true })
const vidas = L({ titulo: 'vidas secas', autoria: 'graciliano ramos' })
const ESTANTE = [dom, cortico, memorias, vidas]

const pronta = () => screen.findByRole('heading', { level: 2, name: 'dom casmurro' })
const abrir = () => render(<MemoryRouter><Estante /></MemoryRouter>)
const titulos = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
const cartao = (titulo: string) => screen.getByRole('heading', { level: 2, name: titulo }).closest('article') as HTMLElement
const escolher = (rotulo: string, opcao: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: rotulo }))
  fireEvent.click(screen.getByRole('option', { name: opcao }))
}
const preencher = (rotulo: string, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } })

beforeEach(() => {
  ;[listar, criar, atualizar, excluir, sair as unknown as Mock].forEach((f) => f.mockReset())
  listar.mockResolvedValue(ESTANTE)
})
afterEach(cleanup)

test('mostra "carregando…" enquanto busca os livros', async () => {
  listar.mockReturnValue(new Promise(() => {}))
  abrir()
  expect(screen.getByText('carregando…')).toBeTruthy()
})

test('lista os livros e as contagens das abas', async () => {
  abrir()
  await screen.findByRole('heading', { level: 2, name: 'dom casmurro' })
  const abas = screen.getAllByRole('tab').map((a) => a.textContent)
  expect(abas).toEqual(['todos · 4', 'favoritos · 2', 'lendo · 2', 'quero ler · 1', 'lidos · 1', 'relendo · 0', 'abandonei · 0'])
  expect(screen.getByRole('tab', { selected: true }).textContent).toBe('todos · 4')
})

test('cada cartão mostra capa, progresso, nota e favorito', async () => {
  abrir()
  await pronta()
  const c = within(cartao('dom casmurro'))
  expect(c.getByText('p. 186 de 300 · 62%')).toBeTruthy()
  expect(c.getByRole('img', { name: 'nota: 3,5 de 5' })).toBeTruthy()
  expect(c.getByRole('img', { name: 'capa de dom casmurro, favorito' })).toBeTruthy()
  expect(c.getByText('machado de assis')).toBeTruthy()
})

test('filtrar por aba mostra só os livros dessa situação', async () => {
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('tab', { name: 'lendo · 2' }))
  expect(titulos()).toEqual(['dom casmurro', 'memórias póstumas'])
  fireEvent.click(screen.getByRole('tab', { name: 'favoritos · 2' }))
  expect(titulos()).toEqual(['dom casmurro', 'memórias póstumas'])
  fireEvent.click(screen.getByRole('tab', { name: 'lidos · 1' }))
  expect(titulos()).toEqual(['o cortiço'])
})

test('uma aba sem livros mostra "nenhum livro aqui"', async () => {
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('tab', { name: 'abandonei · 0' }))
  expect(screen.getByText('nenhum livro aqui')).toBeTruthy()
})

test('a busca acha por título ou autoria, sem ligar para acento e maiúscula', async () => {
  abrir()
  await pronta()
  preencher('buscar', 'MACHADO')
  expect(titulos()).toEqual(['dom casmurro', 'memórias póstumas'])
  preencher('buscar', 'memorias')
  expect(titulos()).toEqual(['memórias póstumas'])
})

test('ordenar por título e por nota', async () => {
  abrir()
  await pronta()
  escolher('ordenar', 'título')
  expect(titulos()).toEqual(['dom casmurro', 'memórias póstumas', 'o cortiço', 'vidas secas'])
  escolher('ordenar', 'nota')
  expect(titulos()).toEqual(['o cortiço', 'memórias póstumas', 'dom casmurro', 'vidas secas'])
})

test('estante vazia mostra o estado vazio', async () => {
  listar.mockResolvedValue([])
  abrir()
  expect(await screen.findByText('sua estante está vazia')).toBeTruthy()
})

test('erro de rede mostra a mensagem e deixa tentar de novo', async () => {
  listar.mockRejectedValueOnce(new Error('sem conexão, tente de novo'))
  abrir()
  expect((await screen.findByRole('alert')).textContent).toContain('sem conexão, tente de novo')
  fireEvent.click(screen.getByRole('button', { name: 'tentar de novo' }))
  expect(await pronta()).toBeTruthy()
})

test('novo livro válido aparece na lista e fecha a janela', async () => {
  const novo = L({ titulo: 'quincas borba', autoria: 'machado de assis', totalPaginas: 200 })
  criar.mockResolvedValue(novo)
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  const janela = screen.getByRole('dialog', { name: 'novo livro' })
  preencher('título', 'quincas borba')
  preencher('autoria', 'machado de assis')
  preencher('total de páginas', '200')
  fireEvent.click(within(janela).getByRole('button', { name: 'salvar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(criar).toHaveBeenCalledWith({ titulo: 'quincas borba', autoria: 'machado de assis', totalPaginas: 200, paginaAtual: 0, situacao: 'quero ler' })
  expect(titulos()[0]).toBe('quincas borba')
})

test('novo livro inválido mostra os motivos e não envia', async () => {
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'salvar' }))
  const aviso = await screen.findByRole('alert')
  expect(aviso.textContent).toContain('o título é obrigatório')
  expect(aviso.textContent).toContain('o total de páginas precisa ser maior que zero')
  expect(criar).not.toHaveBeenCalled()
})

test('salvar com clique duplo envia uma vez só', async () => {
  criar.mockReturnValue(new Promise(() => {}))
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  preencher('título', 'x')
  preencher('total de páginas', '10')
  const botao = within(screen.getByRole('dialog')).getByRole('button', { name: 'salvar' })
  fireEvent.click(botao)
  fireEvent.click(botao)
  await waitFor(() => expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'salvando…' })).toBeTruthy())
  expect((within(screen.getByRole('dialog')).getByRole('button', { name: 'salvando…' }) as HTMLButtonElement).disabled).toBe(true)
  expect(criar).toHaveBeenCalledTimes(1)
})

test('se o servidor recusar ao salvar, mostra o erro e deixa tentar de novo', async () => {
  criar.mockRejectedValue(new Error('sem conexão, tente de novo'))
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  preencher('título', 'x')
  preencher('total de páginas', '10')
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'salvar' }))
  expect((await screen.findByRole('alert')).textContent).toContain('sem conexão, tente de novo')
  expect((within(screen.getByRole('dialog')).getByRole('button', { name: 'salvar' }) as HTMLButtonElement).disabled).toBe(false)
})

test('editar abre o livro preenchido e atualiza o cartão', async () => {
  atualizar.mockResolvedValue({ ...vidas, totalPaginas: 180 })
  abrir()
  await pronta()
  fireEvent.click(within(cartao('vidas secas')).getByRole('button', { name: 'editar' }))
  const janela = screen.getByRole('dialog', { name: 'editar livro' })
  expect((within(janela).getByLabelText('título') as HTMLInputElement).value).toBe('vidas secas')
  preencher('total de páginas', '180')
  fireEvent.click(within(janela).getByRole('button', { name: 'salvar' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(atualizar).toHaveBeenCalledWith(vidas.id, { titulo: 'vidas secas', autoria: 'graciliano ramos', totalPaginas: 180, paginaAtual: 0, situacao: 'quero ler' })
  expect(within(cartao('vidas secas')).getByText('p. 0 de 180 · 0%')).toBeTruthy()
})

test('excluir pede confirmação e só apaga ao confirmar', async () => {
  excluir.mockResolvedValue(undefined)
  abrir()
  await pronta()
  fireEvent.click(within(cartao('vidas secas')).getByRole('button', { name: 'excluir' }))
  let janela = screen.getByRole('dialog', { name: 'excluir livro' })
  expect(janela.textContent).toContain('excluir este livro apaga o caderno e as anotações')
  fireEvent.click(within(janela).getByRole('button', { name: 'cancelar' }))
  expect(excluir).not.toHaveBeenCalled()
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(within(cartao('vidas secas')).getByRole('button', { name: 'excluir' }))
  janela = screen.getByRole('dialog', { name: 'excluir livro' })
  fireEvent.click(within(janela).getByRole('button', { name: 'excluir' }))
  await waitFor(() => expect(screen.queryByRole('heading', { level: 2, name: 'vidas secas' })).toBeNull())
  expect(excluir).toHaveBeenCalledWith(vidas.id)
})

test('a tecla esc fecha a janela', async () => {
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('sair chama o login', async () => {
  abrir()
  fireEvent.click(await screen.findByRole('button', { name: 'sair' }))
  expect(sair).toHaveBeenCalledOnce()
})

test('ao editar, escolher relendo zera o campo da página', async () => {
  abrir()
  await pronta()
  fireEvent.click(within(cartao('dom casmurro')).getByRole('button', { name: 'editar' }))
  const janela = within(screen.getByRole('dialog', { name: 'editar livro' }))
  expect((janela.getByLabelText('parei na página') as HTMLInputElement).value).toBe('186')
  fireEvent.click(janela.getByRole('combobox', { name: 'situação' }))
  fireEvent.click(janela.getByRole('option', { name: 'relendo' }))
  expect((janela.getByLabelText('parei na página') as HTMLInputElement).value).toBe('0')
})

test('na edição, apagar o campo da página não zera o progresso: pede o número', async () => {
  abrir()
  await pronta()
  fireEvent.click(within(cartao('dom casmurro')).getByRole('button', { name: 'editar' }))
  const janela = within(screen.getByRole('dialog', { name: 'editar livro' }))
  fireEvent.change(janela.getByLabelText('parei na página'), { target: { value: '' } })
  fireEvent.click(janela.getByRole('button', { name: 'salvar' }))
  expect(janela.getByRole('alert').textContent).toMatch(/página atual/)
  expect(atualizar).not.toHaveBeenCalled()
})

test('clicar fora da janela não fecha nem perde o que foi digitado', async () => {
  abrir()
  await pronta()
  fireEvent.click(screen.getByRole('button', { name: '+ novo livro' }))
  preencher('título', 'iracema')
  fireEvent.mouseDown(screen.getByRole('dialog').parentElement as HTMLElement)
  expect((screen.getByLabelText('título') as HTMLInputElement).value).toBe('iracema')
})
