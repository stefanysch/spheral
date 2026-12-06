import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Inicio } from '../src/Inicio'

afterEach(cleanup)

test('tela inicial mostra só a logo, com o nome "spheral"', () => {
  const { container } = render(<Inicio />)
  expect(screen.getByRole('heading', { level: 1, name: 'spheral' })).toBeTruthy()
  expect(container.querySelectorAll('svg.logo')).toHaveLength(1)
  expect(container.querySelectorAll('button, a, input, nav')).toHaveLength(0)
})

test('nenhuma cor ou fonte solta em src/', () => {
  const arquivos = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((nome) => /\.(tsx?|css)$/.test(nome) && !nome.endsWith('tokens.css'))
  expect(arquivos.length).toBeGreaterThan(0)
  for (const nome of arquivos) {
    const texto = readFileSync(join('src', nome), 'utf8')
    expect(texto, nome).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i)
    expect(texto, nome).not.toMatch(/font-family:(?!\s*var\()/)
  }
})
