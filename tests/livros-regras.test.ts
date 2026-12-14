import { expect, test } from 'vitest'
import { calcularProgresso, contarPorFiltro, notaValida, validarLivro } from '../src/livros/regras'
import { SITUACOES, type Livro, type NovoLivro } from '../src/livros/tipos'

test.each([
  [186, 300, 62],
  [299, 300, 99],
  [300, 300, 100],
  [0, 300, 0],
  [1, 300, 0],
  [5, 0, 0],
  [400, 300, 100],
  [-3, 300, 0],
])('calcularProgresso(%i, %i) dá %i%', (pagina, total, porcentagem) => {
  expect(calcularProgresso(pagina, total).porcentagem).toBe(porcentagem)
})

test('calcularProgresso devolve a página e o total, com a página limitada ao total', () => {
  expect(calcularProgresso(186, 300)).toEqual({ paginaAtual: 186, totalPaginas: 300, porcentagem: 62 })
  expect(calcularProgresso(400, 300)).toEqual({ paginaAtual: 300, totalPaginas: 300, porcentagem: 100 })
  expect(calcularProgresso(5, 0)).toEqual({ paginaAtual: 0, totalPaginas: 0, porcentagem: 0 })
})

test.each([0, 0.5, 1, 2.5, 4.5, 5])('notaValida aceita %s', (nota) => {
  expect(notaValida(nota)).toBe(true)
})

test.each([5.5, -0.5, 2.3, 4.75, 6, NaN, Infinity])('notaValida recusa %s', (nota) => {
  expect(notaValida(nota)).toBe(false)
})

const valido: NovoLivro = { titulo: 'dom casmurro', totalPaginas: 300 }

test('validarLivro aceita um livro só com título e total de páginas', () => {
  expect(validarLivro(valido)).toEqual([])
  expect(validarLivro({ ...valido, autoria: 'machado de assis', paginaAtual: 300, situacao: 'lido' })).toEqual([])
})

test.each([['vazio', ''], ['só espaços', '   ']])('validarLivro recusa título %s', (_caso, titulo) => {
  expect(validarLivro({ ...valido, titulo })).toEqual(['o título é obrigatório'])
})

test.each([0, -1, 2.5, NaN])('validarLivro recusa total de páginas %s', (totalPaginas) => {
  expect(validarLivro({ ...valido, totalPaginas })).toEqual(['o total de páginas precisa ser maior que zero'])
})

test('validarLivro recusa página atual acima do total', () => {
  expect(validarLivro({ ...valido, paginaAtual: 301 })).toEqual(['a página atual não pode passar do total'])
})

test.each([-1, 1.5])('validarLivro recusa página atual %s', (paginaAtual) => {
  expect(validarLivro({ ...valido, paginaAtual })).toEqual(['a página atual precisa ser um número inteiro, zero ou mais'])
})

test('validarLivro com total inválido não reclama também da página atual', () => {
  expect(validarLivro({ titulo: 'x', totalPaginas: 0, paginaAtual: 5 })).toEqual(['o total de páginas precisa ser maior que zero'])
})

test('validarLivro recusa situação inventada e junta todos os erros', () => {
  const erros = validarLivro({ titulo: ' ', totalPaginas: 0, situacao: 'emprestado' as never })
  expect(erros).toEqual(['o título é obrigatório', 'o total de páginas precisa ser maior que zero', 'a situação não existe'])
})

test('todas as mensagens começam em minúscula', () => {
  const erros = validarLivro({ titulo: '', totalPaginas: -1, paginaAtual: 1.5, situacao: 'x' as never })
  expect(erros.length).toBeGreaterThan(0)
  for (const erro of erros) expect(erro[0]).toBe(erro[0].toLowerCase())
})

function livro(situacao: Livro['situacao'], favorito = false): Livro {
  return { id: crypto.randomUUID(), titulo: 't', autoria: null, totalPaginas: 10, paginaAtual: 0, situacao, nota: 0, favorito, criadoEm: '2026-12-06T00:00:00Z', cadernoId: crypto.randomUUID() }
}

test('contarPorFiltro conta todos, favoritos e cada situação', () => {
  const livros = [livro('lendo', true), livro('lendo'), livro('lido', true), livro('abandonei'), livro('quero ler')]
  expect(contarPorFiltro(livros)).toEqual({ todos: 5, favoritos: 2, lendo: 2, 'quero ler': 1, lido: 1, relendo: 0, abandonei: 1 })
})

test('contarPorFiltro de uma estante vazia dá tudo zero', () => {
  const vazio = contarPorFiltro([])
  expect(vazio.todos).toBe(0)
  expect(vazio.favoritos).toBe(0)
  for (const situacao of SITUACOES) expect(vazio[situacao]).toBe(0)
})

test('o progresso bate com a conta exata em todas as páginas', () => {
  const erradas: string[] = []
  for (let total = 1; total <= 600; total++) {
    for (let pagina = 0; pagina <= total; pagina++) {
      const certo = Number((BigInt(pagina) * 100n) / BigInt(total))
      if (calcularProgresso(pagina, total).porcentagem !== certo) erradas.push(`${pagina}/${total}`)
    }
  }
  expect(erradas).toEqual([])
})

test.each([
  ['título com mais de 300 letras', { titulo: 'a'.repeat(301) }, 'o título pode ter até 300 letras'],
  ['autoria com mais de 300 letras', { autoria: 'a'.repeat(301) }, 'a autoria pode ter até 300 letras'],
  ['mais de 100000 páginas', { totalPaginas: 100001 }, 'o total de páginas pode ser até 100000'],
])('validarLivro recusa %s', (_caso, mudanca, mensagem) => {
  expect(validarLivro({ titulo: 't', totalPaginas: 10, ...mudanca })).toEqual([mensagem])
})
