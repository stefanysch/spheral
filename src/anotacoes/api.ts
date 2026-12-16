import { traduzirErro } from '../auth/servico'
import { supabase } from '../lib/supabase'
import { ErroDeValidacao } from '../livros/api'
import { ordenarAnotacoes, validarAnotacao } from './regras'
import type { Anotacao, NovaAnotacao, Tipo } from './tipos'

type Linha = {
  id: string
  caderno_id: string
  tipo: Tipo
  pagina: number
  texto: string
  intensidade: number | null
  criado_em: string
  atualizado_em: string
}

function deLinha(linha: Linha): Anotacao {
  return {
    id: linha.id,
    cadernoId: linha.caderno_id,
    tipo: linha.tipo,
    pagina: linha.pagina,
    texto: linha.texto,
    intensidade: linha.intensidade,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  }
}

/** só as colunas que a pessoa pode editar: nunca o dono nem o caderno */
function colunasEditaveis(nova: NovaAnotacao) {
  return { tipo: nova.tipo, pagina: nova.pagina, texto: nova.texto, intensidade: nova.intensidade }
}

function mensagemDe(erro: unknown): string {
  const dados = erro as { code?: string; message?: string } | null
  if (/limite de anotações/.test(dados?.message ?? '')) return 'você chegou ao limite de anotações'
  if (dados?.code === 'PGRST116') return 'anotação não encontrada'
  if (dados?.code === '23514') return 'o banco recusou esses valores, confira os campos'
  return traduzirErro(erro)
}

type Resposta<T> = { data: T | null; error: unknown }

async function consultar<T>(pedido: () => PromiseLike<Resposta<T>>): Promise<Resposta<T>> {
  try {
    return await pedido()
  } catch (erro) {
    throw new Error(mensagemDe(erro))
  }
}

async function exigir<T>(pedido: () => PromiseLike<Resposta<T>>): Promise<T> {
  const { data, error } = await consultar(pedido)
  if (error) throw new Error(mensagemDe(error))
  if (data === null) throw new Error('anotação não encontrada')
  return data
}

export async function listarAnotacoes(cadernoId: string): Promise<Anotacao[]> {
  const linhas = await exigir(
    () => supabase.from('anotacoes').select('*').eq('caderno_id', cadernoId) as unknown as PromiseLike<Resposta<Linha[]>>,
  )
  return ordenarAnotacoes(linhas.map(deLinha))
}

/** null tanto para anotação que não existe quanto para a de outra pessoa */
export async function buscarAnotacao(id: string): Promise<Anotacao | null> {
  const { data, error } = await consultar(
    () => supabase.from('anotacoes').select('*').eq('id', id).maybeSingle() as unknown as PromiseLike<Resposta<Linha>>,
  )
  if (error) {
    if ((error as { code?: string }).code === '22P02') return null
    throw new Error(mensagemDe(error))
  }
  return data ? deLinha(data) : null
}

export async function criarAnotacao(cadernoId: string, nova: NovaAnotacao, totalPaginas: number): Promise<Anotacao> {
  const erros = validarAnotacao(nova, totalPaginas)
  if (erros.length) throw new ErroDeValidacao(erros)
  const linha = await exigir(
    () =>
      supabase.from('anotacoes').insert({ caderno_id: cadernoId, ...colunasEditaveis(nova) }).select('*').single() as unknown as PromiseLike<Resposta<Linha>>,
  )
  return deLinha(linha)
}

export async function atualizarAnotacao(id: string, nova: NovaAnotacao, totalPaginas: number): Promise<Anotacao> {
  const erros = validarAnotacao(nova, totalPaginas)
  if (erros.length) throw new ErroDeValidacao(erros)
  const linha = await exigir(
    () =>
      supabase.from('anotacoes').update(colunasEditaveis(nova)).eq('id', id).select('*').single() as unknown as PromiseLike<Resposta<Linha>>,
  )
  return deLinha(linha)
}

export async function excluirAnotacao(id: string): Promise<void> {
  const apagadas = await exigir(
    () => supabase.from('anotacoes').delete().eq('id', id).select('id') as unknown as PromiseLike<Resposta<{ id: string }[]>>,
  )
  if (apagadas.length === 0) throw new Error('anotação não encontrada')
}
