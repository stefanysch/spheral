import { afterAll, beforeAll, expect, test } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// roda contra o projeto real, com duas contas de teste (.env.teste). nunca toca nas outras contas.
const env = process.env
const faltando = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'TESTE_EMAIL_A', 'TESTE_SENHA_A', 'TESTE_EMAIL_B', 'TESTE_SENHA_B'].filter((n) => !env[n]?.trim())
if (faltando.length) throw new Error(`preencha o arquivo .env.teste (faltam: ${faltando.join(', ')})`)

const novoCliente = () =>
  createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } })

async function entrarComo(email: string, senha: string) {
  const cliente = novoCliente()
  const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha })
  if (error || !data.user) throw new Error(`não consegui entrar com a conta de teste ${email}: ${error?.message}`)
  return { cliente, id: data.user.id }
}

let a: { cliente: SupabaseClient; id: string }
let b: { cliente: SupabaseClient; id: string }
const criados: string[] = []

async function criarLivroDeA(dados: Record<string, unknown> = {}) {
  const { data, error } = await a.cliente
    .from('livros')
    .insert({ titulo: 'livro de teste', total_paginas: 300, ...dados })
    .select()
    .single()
  if (data) criados.push(data.id)
  return { data, error }
}

beforeAll(async () => {
  a = await entrarComo(env.TESTE_EMAIL_A!, env.TESTE_SENHA_A!)
  b = await entrarComo(env.TESTE_EMAIL_B!, env.TESTE_SENHA_B!)
})

afterAll(async () => {
  if (criados.length) await a.cliente.from('livros').delete().in('id', criados)
})

test('a cria um livro e o caderno aparece sozinho, do mesmo dono', async () => {
  const { data: livro, error } = await criarLivroDeA()
  expect(error).toBeNull()
  expect(livro?.dono).toBe(a.id)
  const { data: cadernos } = await a.cliente.from('cadernos').select().eq('livro_id', livro!.id)
  expect(cadernos).toHaveLength(1)
  expect(cadernos![0].dono).toBe(a.id)
})

test('b não lista o livro nem o caderno de a', async () => {
  const { data: livro } = await criarLivroDeA()
  const { data: livros } = await b.cliente.from('livros').select().eq('id', livro!.id)
  const { data: cadernos } = await b.cliente.from('cadernos').select().eq('livro_id', livro!.id)
  expect(livros).toEqual([])
  expect(cadernos).toEqual([])
})

test('b não consegue atualizar nem excluir o livro de a', async () => {
  const { data: livro } = await criarLivroDeA({ titulo: 'original' })
  const atualizado = await b.cliente.from('livros').update({ titulo: 'invadido' }).eq('id', livro!.id).select()
  const excluido = await b.cliente.from('livros').delete().eq('id', livro!.id).select()
  expect(atualizado.data).toEqual([])
  expect(excluido.data).toEqual([])
  const { data: intacto } = await a.cliente.from('livros').select().eq('id', livro!.id).single()
  expect(intacto?.titulo).toBe('original')
})

test('b não consegue criar livro com dono de a', async () => {
  const { error } = await b.cliente.from('livros').insert({ titulo: 'falso', total_paginas: 10, dono: a.id })
  expect(error?.code).toBe('42501')
})

test('a não consegue passar o próprio livro para o dono b', async () => {
  const { data: livro } = await criarLivroDeA()
  const { data } = await a.cliente.from('livros').update({ dono: b.id }).eq('id', livro!.id).select()
  expect(data ?? []).toEqual([])
})

test('ninguém cria, muda ou apaga cadernos pelo cliente', async () => {
  const { data: livro } = await criarLivroDeA()
  const { data: caderno } = await a.cliente.from('cadernos').select().eq('livro_id', livro!.id).single()
  const criar = await b.cliente.from('cadernos').insert({ livro_id: livro!.id, dono: b.id })
  const apagar = await a.cliente.from('cadernos').delete().eq('id', caderno!.id).select()
  expect(criar.error?.code).toBe('42501')
  expect(apagar.data ?? []).toEqual([])
})

test('excluir o livro apaga o caderno junto', async () => {
  const { data: livro } = await criarLivroDeA()
  await a.cliente.from('livros').delete().eq('id', livro!.id)
  const { data } = await a.cliente.from('cadernos').select().eq('livro_id', livro!.id)
  expect(data).toEqual([])
})

test.each([
  ['total de páginas 0', { total_paginas: 0 }],
  ['total de páginas negativo', { total_paginas: -5 }],
  ['página atual maior que o total', { total_paginas: 100, pagina_atual: 101 }],
  ['página atual negativa', { pagina_atual: -1 }],
  ['nota 6', { nota: 6 }],
  ['nota 5.5', { nota: 5.5 }],
  ['nota negativa', { nota: -0.5 }],
  ['nota quebrada fora da meia estrela (2.3)', { nota: 2.3 }],
  ['situação inventada', { situacao: 'emprestado' }],
  ['título vazio', { titulo: '   ' }],
])('o banco recusa %s', async (_caso, dados) => {
  const { data, error } = await criarLivroDeA(dados)
  expect(data).toBeNull()
  expect(error?.code).toBe('23514')
})

test('o banco aceita os valores certos nos limites', async () => {
  const { data, error } = await criarLivroDeA({ total_paginas: 300, pagina_atual: 300, nota: 5, situacao: 'lido', autoria: null })
  expect(error).toBeNull()
  expect(data?.pagina_atual).toBe(300)
})

test.each([0, 0.5, 2, 2.5, 3.5, 5])('o banco aceita a nota %s e devolve o mesmo número', async (nota) => {
  const { data, error } = await criarLivroDeA({ nota })
  expect(error).toBeNull()
  expect(data?.nota).toBe(nota)
})

test('sem login, nada é lido nem criado', async () => {
  const anonimo = novoCliente()
  const lido = await anonimo.from('livros').select()
  const criado = await anonimo.from('livros').insert({ titulo: 'anônimo', total_paginas: 1 })
  expect([null, '42501']).toContain(lido.error?.code ?? null)
  expect(lido.data ?? []).toEqual([])
  expect(criado.error?.code).toBe('42501')
})

test.each([
  ['título com mais de 300 letras', { titulo: 'a'.repeat(301) }],
  ['autoria com mais de 300 letras', { autoria: 'a'.repeat(301) }],
  ['mais de 100000 páginas', { total_paginas: 100001 }],
])('o banco recusa %s', async (_caso, dados) => {
  const { error } = await criarLivroDeA(dados)
  expect(error?.code).toBe('23514')
})
