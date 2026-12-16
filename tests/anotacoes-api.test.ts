import { beforeEach, expect, test, vi, type Mock } from 'vitest'

vi.mock('../src/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { atualizarAnotacao, buscarAnotacao, criarAnotacao, excluirAnotacao, listarAnotacoes } from '../src/anotacoes/api'
import { supabase } from '../src/lib/supabase'
import { ErroDeValidacao } from '../src/livros/api'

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
  id: 'a1',
  caderno_id: 'c1',
  dono: 'u1',
  tipo: 'trecho',
  pagina: 42,
  texto: 'um trecho',
  intensidade: 4,
  criado_em: '2026-12-16T10:00:00Z',
  atualizado_em: '2026-12-16T11:00:00Z',
}

const esperada = {
  id: 'a1',
  cadernoId: 'c1',
  tipo: 'trecho',
  pagina: 42,
  texto: 'um trecho',
  intensidade: 4,
  criadoEm: '2026-12-16T10:00:00Z',
  atualizadoEm: '2026-12-16T11:00:00Z',
}

const nova = { tipo: 'trecho' as const, pagina: 42, texto: 'um trecho', intensidade: 4 }

beforeEach(() => {
  from.mockReset()
})

test('listarAnotacoes pede as do caderno e devolve ordenadas', async () => {
  const depois = { ...linha, id: 'a2', pagina: 90 }
  const { enviado } = banco({ data: [depois, linha], error: null })
  const lista = await listarAnotacoes('c1')
  expect(from).toHaveBeenCalledWith('anotacoes')
  expect(enviado('eq')).toEqual(['caderno_id', 'c1'])
  expect(lista.map((n) => n.id)).toEqual(['a1', 'a2'])
  expect(lista[0]).toEqual(esperada)
})

test('buscarAnotacao devolve a anotação, e null para ausente e para id malformado', async () => {
  banco({ data: linha, error: null })
  expect(await buscarAnotacao('a1')).toEqual(esperada)
  banco({ data: null, error: null })
  expect(await buscarAnotacao('nao-existe')).toBeNull()
  banco({ data: null, error: { code: '22P02', message: 'invalid input syntax for type uuid' } })
  expect(await buscarAnotacao('lixo')).toBeNull()
})

test('criarAnotacao envia caderno_id, tipo, pagina, texto e intensidade em colunas', async () => {
  const { enviado } = banco({ data: linha, error: null })
  expect(await criarAnotacao('c1', nova, 300)).toEqual(esperada)
  expect(enviado('insert')).toEqual([{ caderno_id: 'c1', tipo: 'trecho', pagina: 42, texto: 'um trecho', intensidade: 4 }])
})

test('criarAnotacao aceita intensidade vazia', async () => {
  const { enviado } = banco({ data: { ...linha, intensidade: null }, error: null })
  const criada = await criarAnotacao('c1', { ...nova, intensidade: null }, 300)
  expect(criada.intensidade).toBeNull()
  expect((enviado('insert') as Record<string, unknown>[])[0].intensidade).toBeNull()
})

test('criarAnotacao com página acima do total lança ErroDeValidacao e não chama o banco', async () => {
  await expect(criarAnotacao('c1', { ...nova, pagina: 301 }, 300)).rejects.toBeInstanceOf(ErroDeValidacao)
  expect(from).not.toHaveBeenCalled()
})

test('atualizarAnotacao envia só as colunas editáveis (não envia dono nem caderno_id)', async () => {
  const { enviado } = banco({ data: linha, error: null })
  expect(await atualizarAnotacao('a1', nova, 300)).toEqual(esperada)
  expect(enviado('update')).toEqual([{ tipo: 'trecho', pagina: 42, texto: 'um trecho', intensidade: 4 }])
  expect(enviado('eq')).toEqual(['id', 'a1'])
})

test('atualizarAnotacao valida antes de chamar o banco', async () => {
  await expect(atualizarAnotacao('a1', { ...nova, texto: '  ' }, 300)).rejects.toBeInstanceOf(ErroDeValidacao)
  expect(from).not.toHaveBeenCalled()
})

test('excluirAnotacao lança "anotação não encontrada" quando nada some', async () => {
  banco({ data: [], error: null })
  await expect(excluirAnotacao('a1')).rejects.toThrow('anotação não encontrada')
  banco({ data: [{ id: 'a1' }], error: null })
  await expect(excluirAnotacao('a1')).resolves.toBeUndefined()
})

test('erros do banco viram mensagens em português', async () => {
  banco({ data: null, error: { code: '23514', message: 'violates check constraint' } })
  await expect(criarAnotacao('c1', nova, 300)).rejects.toThrow('o banco recusou esses valores, confira os campos')
  banco({ data: null, error: { code: '23514', message: 'limite de anotações atingido' } })
  await expect(criarAnotacao('c1', nova, 300)).rejects.toThrow('você chegou ao limite de anotações')
  from.mockImplementation(() => { throw new TypeError('Failed to fetch') })
  await expect(listarAnotacoes('c1')).rejects.toThrow(/conexão|internet/)
})
