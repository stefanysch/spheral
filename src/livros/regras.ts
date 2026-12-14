import { SITUACOES, type Livro, type NovoLivro, type Situacao } from './tipos'

export type Progresso = { paginaAtual: number; totalPaginas: number; porcentagem: number }

/** os mesmos limites que o banco impõe (migração 0003) */
export const LIMITE_TEXTO = 300
export const LIMITE_PAGINAS = 100000

/** porcentagem inteira, arredondada para baixo: só chega a 100 quando o livro termina */
export function calcularProgresso(paginaAtual: number, totalPaginas: number): Progresso {
  const total = Math.max(0, totalPaginas)
  const pagina = Math.min(Math.max(0, paginaAtual), total)
  const porcentagem = total === 0 ? 0 : Math.floor((pagina * 100) / total)
  return { paginaAtual: pagina, totalPaginas: total, porcentagem }
}

/** de 0 a 5, de meia em meia */
export function notaValida(nota: number): boolean {
  return Number.isFinite(nota) && nota >= 0 && nota <= 5 && Number.isInteger(nota * 2)
}

export function validarLivro(livro: NovoLivro): string[] {
  const erros: string[] = []
  if (!livro.titulo.trim()) erros.push('o título é obrigatório')
  else if (livro.titulo.length > LIMITE_TEXTO) erros.push(`o título pode ter até ${LIMITE_TEXTO} letras`)
  if ((livro.autoria?.length ?? 0) > LIMITE_TEXTO) erros.push(`a autoria pode ter até ${LIMITE_TEXTO} letras`)

  const totalValido = Number.isInteger(livro.totalPaginas) && livro.totalPaginas > 0
  if (!totalValido) erros.push('o total de páginas precisa ser maior que zero')
  else if (livro.totalPaginas > LIMITE_PAGINAS) erros.push(`o total de páginas pode ser até ${LIMITE_PAGINAS}`)

  const pagina = livro.paginaAtual
  if (pagina !== undefined) {
    if (!Number.isInteger(pagina) || pagina < 0) erros.push('a página atual precisa ser um número inteiro, zero ou mais')
    else if (totalValido && pagina > livro.totalPaginas) erros.push('a página atual não pode passar do total')
  }

  if (livro.situacao !== undefined && !SITUACOES.includes(livro.situacao)) erros.push('a situação não existe')
  return erros
}

export type Contagens = { todos: number; favoritos: number } & Record<Situacao, number>

export function contarPorFiltro(livros: Livro[]): Contagens {
  const contagens = { todos: livros.length, favoritos: 0 } as Contagens
  for (const situacao of SITUACOES) contagens[situacao] = 0
  for (const livro of livros) {
    contagens[livro.situacao] += 1
    if (livro.favorito) contagens.favoritos += 1
  }
  return contagens
}
