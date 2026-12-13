import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const tokens = readFileSync('src/styles/tokens.css', 'utf8')
const PAGINAS = ['index.html', 'componentes.html']
const ANTIGAS = /bricolage|quicksand|caviar/i

test('os três temas usam gowun batang nos títulos, com peso 400', () => {
  const titulos = [...tokens.matchAll(/--font-title:\s*([^;]+);/g)].map((m) => m[1])
  expect(titulos).toHaveLength(3)
  titulos.forEach((valor) => expect(valor).toMatch(/^'Gowun Batang', serif$/))
  const pesos = [...tokens.matchAll(/--font-title-weight:\s*([^;]+);/g)].map((m) => m[1].trim())
  expect(pesos).toEqual(['400', '400', '400'])
})

test('meridiano usa spline sans mono nos rótulos; compacta e neon, eb garamond', () => {
  const rotulos = [...tokens.matchAll(/--font-label:\s*([^;]+);/g)].map((m) => m[1])
  expect(rotulos.filter((r) => r.includes('Spline Sans Mono'))).toHaveLength(1)
  expect(rotulos.filter((r) => r.includes('EB Garamond'))).toHaveLength(2)
})

test.each(PAGINAS)('%s carrega gowun batang 400 e 700, e nenhuma fonte antiga', (pagina) => {
  const html = readFileSync(pagina, 'utf8')
  expect(html).toContain('family=Gowun+Batang:wght@400;700')
  expect(html).toContain('family=Instrument+Sans:wght@400;500;600')
  expect(html).toContain('family=Spline+Sans+Mono:wght@400;500')
  expect(html).toContain('family=EB+Garamond:ital,wght@0,400;0,500;1,400')
  expect(html).not.toMatch(ANTIGAS)
})

test('tokens.css não cita mais as fontes antigas', () => {
  expect(tokens).not.toMatch(ANTIGAS)
})
