import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// roda contra o projeto real do supabase, com as contas de teste de .env.teste
export default defineConfig({
  test: {
    include: ['tests-integracao/**/*.test.ts'],
    environment: 'node',
    env: loadEnv('teste', process.cwd(), ''),
    testTimeout: 20000,
  },
})
