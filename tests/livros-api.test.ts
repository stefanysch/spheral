import { beforeEach, expect, test, vi, type Mock } from 'vitest'

vi.mock('../src/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { supabase } from '../src/lib/supabase'
import { atualizarLivro, buscarLivro, criarLivro, excluirLivro, listarLivros } from '../src/livros/api'

const from = supabase.from as unknown as Mock

type Chamada = [string, unknown[]]

/** simula a cadeia do supabase (select, eq, order...) e guarda o que foi chamado */
function banco(resultado: unknown) {
  const chamadas: Chamada[] = []
  const cadeia: unknown = new Proxy({}, {
    get(_alvo, nome) {
      if (nome === 'then') return (ok: (v: unknown) => unknown) => Promise.resolve(resultado).then(ok)
      return (...args: unknown[]) => {
        chamadas.push([String(nome), args])
        return cadeia
      }
    },
  })
  from.mockReturnValue(cadeia)
  return { chamadas, enviado: (metodo: string) => chamadas.find(([nome]) => nome === metodo)?.[1] }
}

const linha = {
  id: 'id-1',
  titulo: 'dom casmurro',
  autoria: 'machado de assis',
  total_paginas: 300,
  pagina_atual: 186,
  situacao: 'lendo',
  nota: 3.5,
  favorito: true,
  criado_em: '2026-12-06T12:00:00Z',
  cadernos: { id: 'caderno-1' },
}

const livroEsperado = {
  id: 'id-1',
  titulo: 'dom casmurro',
  autoria: 'machado de assis',
  totalPaginas: 300,
  paginaAtual: 186,
  situacao: 'lendo',
  nota: 3.5,
  favorito: true,
  criadoEm: '2026-12-06T12:00:00Z',
  cadernoId: 'caderno-1',
}

beforeEach(() => {
  from.mockReset()
})

test('listarLivros converte as colunas, traz o caderno e ordena do mais recente', async () => {
  const { enviado } = banco({ data: [linha], error: null })
  expect(await listarLivros()).toEqual([livroEsperado])
  expect(from).toHaveBeenCalledWith('livros')
  expect(enviado('order')).toEqual(['criado_em', { ascending: false }])
})

test('listarLivros aceita o caderno vindo como lista', async () => {
  banco({ data: [{ ...linha, cadernos: [{ id: 'caderno-1' }] }], error: null })
  expect((await listarLivros())[0].cadernoId).toBe('caderno-1')
})

test('buscarLivro devolve o livro', async () => {
  banco({ data: linha, error: null })
  expect(await buscarLivro('id-1')).toEqual(livroEsperado)
})

test('buscarLivro devolve null quando não há linha (inexistente ou de outra pessoa)', async () => {
  banco({ data: null, error: null })
  expect(await buscarLivro('id-de-outra-pessoa')).toBeNull()
})

test('buscarLivro devolve null quando o id nem é um identificador válido', async () => {
  banco({ data: null, error: { code: '22P02', message: 'invalid input syntax for type uuid' } })
  expect(await buscarLivro('abc')).toBeNull()
})

test('criarLivro com dados inválidos não chama o banco e diz o que está errado', async () => {
  await expect(criarLivro({ titulo: '  ', totalPaginas: 0 })).rejects.toThrow('o título é obrigatório')
  expect(from).not.toHaveBeenCalled()
})

test('criarLivro envia só os campos do livro, em snake_case e sem dono', async () => {
  const { enviado } = banco({ data: linha, error: null })
  const criado = await criarLivro({ titulo: 'dom casmurro', autoria: 'machado de assis', totalPaginas: 300, paginaAtual: 186, situacao: 'lendo' })
  expect(criado).toEqual(livroEsperado)
  expect(enviado('insert')).toEqual([{ titulo: 'dom casmurro', autoria: 'machado de assis', total_paginas: 300, pagina_atual: 186, situacao: 'lendo' }])
})

test('atualizarLivro com nota 2.3 não chama o banco', async () => {
  await expect(atualizarLivro('id-1', { nota: 2.3 })).rejects.toThrow('a nota vai de 0 a 5, de meia em meia')
  expect(from).not.toHaveBeenCalled()
})

test('mudar a situação para relendo envia só a situação e não mexe na página atual', async () => {
  const { enviado } = banco({ data: { ...linha, situacao: 'relendo' }, error: null })
  const atualizado = await atualizarLivro('id-1', { situacao: 'relendo' })
  expect(enviado('update')).toEqual([{ situacao: 'relendo' }])
  expect(atualizado.situacao).toBe('relendo')
  expect(atualizado.paginaAtual).toBe(186)
})

test('atualizarLivro converte os nomes para as colunas do banco', async () => {
  const { enviado } = banco({ data: linha, error: null })
  await atualizarLivro('id-1', { paginaAtual: 200, totalPaginas: 320, nota: 4.5, favorito: false })
  expect(enviado('update')).toEqual([{ pagina_atual: 200, total_paginas: 320, nota: 4.5, favorito: false }])
})

test('atualizarLivro de um livro que não é seu diz "livro não encontrado"', async () => {
  banco({ data: null, error: { code: 'PGRST116', message: 'The result contains 0 rows' } })
  await expect(atualizarLivro('alheio', { favorito: true })).rejects.toThrow('livro não encontrado')
})

test('excluirLivro apaga e confirma pela linha devolvida', async () => {
  const { enviado } = banco({ data: [{ id: 'id-1' }], error: null })
  await excluirLivro('id-1')
  expect(from).toHaveBeenCalledWith('livros')
  expect(enviado('eq')).toEqual(['id', 'id-1'])
})

test('excluirLivro sem nenhuma linha afetada diz "livro não encontrado"', async () => {
  banco({ data: [], error: null })
  await expect(excluirLivro('alheio')).rejects.toThrow('livro não encontrado')
})

test('erro de rede vira mensagem em português', async () => {
  banco({ data: null, error: new TypeError('Failed to fetch') })
  await expect(listarLivros()).rejects.toThrow('sem conexão, tente de novo')
})

test('o banco recusar uma regra vira mensagem em português', async () => {
  banco({ data: null, error: { code: '23514', message: 'violates check constraint' } })
  await expect(atualizarLivro('id-1', { paginaAtual: 9999 })).rejects.toThrow('o banco recusou esses valores, confira os números')
})

test('promessa rejeitada (internet fora) também vira mensagem em português', async () => {
  from.mockImplementation(() => { throw new TypeError('Failed to fetch') })
  await expect(listarLivros()).rejects.toThrow('sem conexão, tente de novo')
})
