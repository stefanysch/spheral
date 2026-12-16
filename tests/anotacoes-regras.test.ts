import { describe, expect, test } from 'vitest'
import type { Anotacao, NovaAnotacao } from '../src/anotacoes/tipos'
import {
  contarPorTipo,
  filtrarAnotacoes,
  ordenarAnotacoes,
  validarAnotacao,
} from '../src/anotacoes/regras'

const valida: NovaAnotacao = { tipo: 'trecho', pagina: 10, texto: 'um trecho bonito', intensidade: 3 }

function nota(id: string, extra: Partial<Anotacao> = {}): Anotacao {
  return {
    id, cadernoId: 'c1', tipo: 'trecho', pagina: 1, texto: 'x', intensidade: 3,
    criadoEm: '2026-12-01T10:00:00Z', atualizadoEm: '2026-12-01T10:00:00Z', ...extra,
  }
}

describe('validarAnotacao', () => {
  test('aceita uma anotação válida', () => {
    expect(validarAnotacao(valida, 300)).toEqual([])
  })
  test('exige texto, mesmo só com espaços', () => {
    expect(validarAnotacao({ ...valida, texto: '' }, 300)).toEqual(['o texto é obrigatório'])
    expect(validarAnotacao({ ...valida, texto: '   ' }, 300)).toEqual(['o texto é obrigatório'])
  })
  test('limita o texto a 5000 letras', () => {
    expect(validarAnotacao({ ...valida, texto: 'a'.repeat(5000) }, 300)).toEqual([])
    expect(validarAnotacao({ ...valida, texto: 'a'.repeat(5001) }, 300)).toEqual(['o texto pode ter até 5000 letras'])
  })
  test.each([-1, 1.5, NaN])('recusa a página %s', (pagina) => {
    expect(validarAnotacao({ ...valida, pagina }, 300)).toEqual(['a página precisa ser um número inteiro, zero ou mais'])
  })
  test('a página não passa do total do livro', () => {
    expect(validarAnotacao({ ...valida, pagina: 300 }, 300)).toEqual([])
    expect(validarAnotacao({ ...valida, pagina: 301 }, 300)).toEqual(['a página não pode passar do total do livro'])
  })
  test('a intensidade é opcional', () => {
    expect(validarAnotacao({ ...valida, intensidade: null }, 300)).toEqual([])
  })
  test.each([0, 6, 2.5])('recusa a intensidade %s', (intensidade) => {
    expect(validarAnotacao({ ...valida, intensidade }, 300)).toEqual(['a intensidade vai de 1 a 5'])
  })
  test('recusa tipo que não existe', () => {
    expect(validarAnotacao({ ...valida, tipo: 'ideia' as never }, 300)).toEqual(['o tipo não existe'])
  })
  test('devolve uma mensagem por problema, na ordem tipo, texto, página, intensidade', () => {
    const erros = validarAnotacao({ tipo: 'x' as never, texto: '', pagina: -1, intensidade: 9 }, 300)
    expect(erros).toEqual([
      'o tipo não existe',
      'o texto é obrigatório',
      'a página precisa ser um número inteiro, zero ou mais',
      'a intensidade vai de 1 a 5',
    ])
  })
})

describe('ordenarAnotacoes', () => {
  test('ordena por página e desempata pela data, sem mexer na lista original', () => {
    const lista = [
      nota('c', { pagina: 5, criadoEm: '2026-12-03T00:00:00Z' }),
      nota('b', { pagina: 5, criadoEm: '2026-12-02T00:00:00Z' }),
      nota('a', { pagina: 1 }),
    ]
    const copia = [...lista]
    expect(ordenarAnotacoes(lista).map((n) => n.id)).toEqual(['a', 'b', 'c'])
    expect(lista).toEqual(copia)
  })
})

describe('filtrarAnotacoes', () => {
  const lista = [
    nota('1', { tipo: 'trecho', intensidade: 5 }),
    nota('2', { tipo: 'trecho', intensidade: 2 }),
    nota('3', { tipo: 'palavra nova', intensidade: 5 }),
  ]
  test('"todas" não filtra', () => {
    expect(filtrarAnotacoes(lista, 'todas', 'todas')).toHaveLength(3)
  })
  test('combina tipo e intensidade', () => {
    expect(filtrarAnotacoes(lista, 'trecho', 'todas').map((n) => n.id)).toEqual(['1', '2'])
    expect(filtrarAnotacoes(lista, 'todas', 5).map((n) => n.id)).toEqual(['1', '3'])
    expect(filtrarAnotacoes(lista, 'trecho', 5).map((n) => n.id)).toEqual(['1'])
  })
  test('as sem intensidade só aparecem em "todas"', () => {
    const com = [...lista, nota('4', { intensidade: null })]
    expect(filtrarAnotacoes(com, 'todas', 'todas')).toHaveLength(4)
    expect(filtrarAnotacoes(com, 'todas', 5).map((n) => n.id)).toEqual(['1', '3'])
  })
})

describe('contarPorTipo', () => {
  test('conta todas e cada tipo, com zero nos que não têm anotação', () => {
    const lista = [nota('1'), nota('2'), nota('3', { tipo: 'palavra nova' })]
    expect(contarPorTipo(lista)).toEqual({ todas: 3, trecho: 2, 'anotação': 0, 'palavra nova': 1 })
  })
})
