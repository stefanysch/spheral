export const TIPOS = ['trecho', 'anotação', 'palavra nova'] as const

export type Tipo = (typeof TIPOS)[number]

export type Anotacao = {
  id: string
  cadernoId: string
  tipo: Tipo
  pagina: number
  texto: string
  /** de 1 a 5; vazia quando a pessoa não marcou */
  intensidade: number | null
  criadoEm: string
  atualizadoEm: string
}

export type NovaAnotacao = {
  tipo: Tipo
  pagina: number
  texto: string
  /** de 1 a 5; vazia quando a pessoa não marcou */
  intensidade: number | null
}
