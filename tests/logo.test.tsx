import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Logo, type VarianteLogo } from '../src/components/Logo'

afterEach(cleanup)

test.each<[VarianteLogo, string]>([
  ['vertical', '-10 -6 474 340'],
  ['horizontal', '-6 -6 615 162'],
  ['simbolo', '0 0 64 64'],
])('logo %s usa a proporção oficial e se chama spheral', (variante, caixa) => {
  render(<Logo variante={variante} largura={200} />)
  const logo = screen.getByRole('img', { name: 'spheral' })
  expect(logo.getAttribute('viewBox')).toBe(caixa)
  expect(logo.getAttribute('width')).toBe('200')
})

test('logo padrão é a vertical e tem o nome desenhado em 7 letras', () => {
  const { container } = render(<Logo />)
  expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('-10 -6 474 340')
  expect(container.querySelectorAll('.logo__letras path')).toHaveLength(7)
})

test('simbolo não tem letras', () => {
  const { container } = render(<Logo variante="simbolo" />)
  expect(container.querySelectorAll('.logo__letras')).toHaveLength(0)
})
