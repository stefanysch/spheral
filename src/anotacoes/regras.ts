import { TIPOS, type Anotacao, type NovaAnotacao, type Tipo } from './tipos'

/** o mesmo limite que o banco impõe (migração 0004) */
export const LIMITE_TEXTO_ANOTACAO = 5000

export type FiltroTipo = Tipo | 'todas'
export type FiltroIntensidade = number | 'todas'

export function validarAnotacao(nova: NovaAnotacao, totalPaginas: number): string[] {
  const erros: string[] = []
  if (!TIPOS.includes(nova.tipo)) erros.push('o tipo não existe')

  if (!nova.texto.trim()) erros.push('o texto é obrigatório')
  else if (nova.texto.length > LIMITE_TEXTO_ANOTACAO) erros.push(`o texto pode ter até ${LIMITE_TEXTO_ANOTACAO} letras`)

  if (!Number.isInteger(nova.pagina) || nova.pagina < 0) erros.push('a página precisa ser um número inteiro, zero ou mais')
  else if (nova.pagina > totalPaginas) erros.push('a página não pode passar do total do livro')

  const intensidade = nova.intensidade
  if (intensidade !== null && (!Number.isInteger(intensidade) || intensidade < 1 || intensidade > 5)) {
    erros.push('a intensidade vai de 1 a 5')
  }
  return erros
}

/** página crescente; na mesma página, a mais antiga primeiro */
export function ordenarAnotacoes(lista: Anotacao[]): Anotacao[] {
  return [...lista].sort(
    (a, b) => a.pagina - b.pagina || new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime(),
  )
}

export function filtrarAnotacoes(lista: Anotacao[], tipo: FiltroTipo, intensidade: FiltroIntensidade): Anotacao[] {
  return lista.filter(
    (n) => (tipo === 'todas' || n.tipo === tipo) && (intensidade === 'todas' || n.intensidade === intensidade),
  )
}

export function contarPorTipo(lista: Anotacao[]): Record<FiltroTipo, number> {
  const contagens = { todas: lista.length } as Record<FiltroTipo, number>
  for (const tipo of TIPOS) contagens[tipo] = 0
  for (const n of lista) contagens[n.tipo] += 1
  return contagens
}
