import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: ['index.html', 'componentes.html'] } },
  test: { environment: 'jsdom', exclude: [...configDefaults.exclude, 'tests-integracao/**'] },
})
