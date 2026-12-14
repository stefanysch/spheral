import { traduzirErro } from '../auth/servico'
import { supabase } from '../lib/supabase'
import { notaValida, validarLivro } from './regras'
import type { Livro, NovoLivro, Situacao } from './tipos'

type Caderno = { id: string }
type Linha = {
  id: string
  titulo: string
  autoria: string | null
  total_paginas: number
  pagina_atual: number
  situacao: Situacao
  nota: number | string
  favorito: boolean
  criado_em: string
  cadernos: Caderno | Caderno[] | null
}

export type Mudancas = Partial<Omit<Livro, 'id' | 'cadernoId' | 'criadoEm'>>

/** o livro e o caderno vêm juntos: cada livro tem um caderno */
const COLUNAS = '*, cadernos(id)'

/** os motivos pelos quais o formulário de livro foi recusado, um por item */
export class ErroDeValidacao extends Error {
  constructor(readonly mensagens: string[]) {
    super(mensagens.join('; '))
  }
}

function deLinha(linha: Linha): Livro {
  const caderno = Array.isArray(linha.cadernos) ? linha.cadernos[0] : linha.cadernos
  return {
    id: linha.id,
    titulo: linha.titulo,
    autoria: linha.autoria,
    totalPaginas: linha.total_paginas,
    paginaAtual: linha.pagina_atual,
    situacao: linha.situacao,
    nota: Number(linha.nota),
    favorito: linha.favorito,
    criadoEm: linha.criado_em,
    cadernoId: caderno?.id ?? '',
  }
}

const COLUNA_DE: Record<keyof Mudancas, string> = {
  titulo: 'titulo',
  autoria: 'autoria',
  totalPaginas: 'total_paginas',
  paginaAtual: 'pagina_atual',
  situacao: 'situacao',
  nota: 'nota',
  favorito: 'favorito',
}

function paraColunas(mudancas: Mudancas): Record<string, unknown> {
  const colunas: Record<string, unknown> = {}
  for (const [campo, valor] of Object.entries(mudancas)) {
    if (valor !== undefined) colunas[COLUNA_DE[campo as keyof Mudancas]] = valor
  }
  return colunas
}

function mensagemDe(erro: unknown): string {
  const codigo = (erro as { code?: string } | null)?.code
  if (codigo === 'PGRST116') return 'livro não encontrado'
  if (/limite de livros/.test((erro as { message?: string } | null)?.message ?? '')) return 'a estante chegou ao limite de livros'
  if (codigo === '23514') return 'o banco recusou esses valores, confira os números'
  return traduzirErro(erro)
}

type Resposta<T> = { data: T | null; error: unknown }

async function consultar<T>(pedido: () => PromiseLike<Resposta<T>>): Promise<Resposta<T>> {
  let resposta: Resposta<T>
  try {
    resposta = await pedido()
  } catch (erro) {
    throw new Error(mensagemDe(erro))
  }
  return resposta
}

async function exigir<T>(pedido: () => PromiseLike<Resposta<T>>): Promise<T> {
  const { data, error } = await consultar(pedido)
  if (error) throw new Error(mensagemDe(error))
  if (data === null) throw new Error('livro não encontrado')
  return data
}

export async function listarLivros(): Promise<Livro[]> {
  const linhas = await exigir(() =>
    supabase.from('livros').select(COLUNAS).order('criado_em', { ascending: false }) as unknown as PromiseLike<Resposta<Linha[]>>,
  )
  return linhas.map(deLinha)
}

/** null tanto para livro que não existe quanto para o de outra pessoa */
export async function buscarLivro(id: string): Promise<Livro | null> {
  const { data, error } = await consultar(
    () => supabase.from('livros').select(COLUNAS).eq('id', id).maybeSingle() as unknown as PromiseLike<Resposta<Linha>>,
  )
  if (error) {
    if ((error as { code?: string }).code === '22P02') return null
    throw new Error(mensagemDe(error))
  }
  return data ? deLinha(data) : null
}

export async function criarLivro(novo: NovoLivro): Promise<Livro> {
  const erros = validarLivro(novo)
  if (erros.length) throw new ErroDeValidacao(erros)
  const linha = await exigir(
    () => supabase.from('livros').insert(paraColunas(novo)).select(COLUNAS).single() as unknown as PromiseLike<Resposta<Linha>>,
  )
  return deLinha(linha)
}

export async function atualizarLivro(id: string, mudancas: Mudancas): Promise<Livro> {
  if (mudancas.nota !== undefined && !notaValida(mudancas.nota)) {
    throw new ErroDeValidacao(['a nota vai de 0 a 5, de meia em meia'])
  }
  const linha = await exigir(
    () =>
      supabase.from('livros').update(paraColunas(mudancas)).eq('id', id).select(COLUNAS).single() as unknown as PromiseLike<Resposta<Linha>>,
  )
  return deLinha(linha)
}

export async function excluirLivro(id: string): Promise<void> {
  const apagados = await exigir(
    () => supabase.from('livros').delete().eq('id', id).select('id') as unknown as PromiseLike<Resposta<{ id: string }[]>>,
  )
  if (apagados.length === 0) throw new Error('livro não encontrado')
}
