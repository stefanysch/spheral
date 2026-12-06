import { expect, test } from 'vitest'
import { lerConfiguracao } from '../src/lib/configuracao'

const MENSAGEM = 'faltam as chaves do supabase no arquivo .env'

test('lerConfiguracao devolve url e chave', () => {
  const env = { VITE_SUPABASE_URL: 'https://exemplo.supabase.co', VITE_SUPABASE_ANON_KEY: 'chave-publica' }
  expect(lerConfiguracao(env)).toEqual({ url: 'https://exemplo.supabase.co', chave: 'chave-publica' })
})

test.each([
  ['sem a url', { VITE_SUPABASE_ANON_KEY: 'chave-publica' }],
  ['sem a chave', { VITE_SUPABASE_URL: 'https://exemplo.supabase.co' }],
  ['url vazia', { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: 'chave-publica' }],
  ['chave vazia', { VITE_SUPABASE_URL: 'https://exemplo.supabase.co', VITE_SUPABASE_ANON_KEY: '' }],
  ['url só com espaços', { VITE_SUPABASE_URL: '   ', VITE_SUPABASE_ANON_KEY: 'chave-publica' }],
])('lerConfiguracao lança erro em português quando falta algo: %s', (_caso, env) => {
  expect(() => lerConfiguracao(env)).toThrow(MENSAGEM)
})
