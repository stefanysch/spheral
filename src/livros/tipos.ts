export const SITUACOES = ['lendo', 'quero ler', 'lido', 'relendo', 'abandonei'] as const

export type Situacao = (typeof SITUACOES)[number]

export type Livro = {
  id: string
  titulo: string
  autoria: string | null
  totalPaginas: number
  paginaAtual: number
  situacao: Situacao
  /** de 0 a 5, de meia em meia estrela */
  nota: number
  favorito: boolean
  criadoEm: string
  cadernoId: string
}

export type NovoLivro = {
  titulo: string
  autoria?: string
  totalPaginas: number
  paginaAtual?: number
  situacao?: Situacao
}
