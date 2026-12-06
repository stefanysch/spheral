import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Capa } from '../src/components/Capa'
import { Coracao } from '../src/components/Coracao'
import { Progresso } from '../src/components/Progresso'

afterEach(cleanup)

test('Progresso mostra a página, o total e a porcentagem calculada', () => {
  const { container } = render(<Progresso paginaAtual={186} totalPaginas={300} />)
  expect(screen.getByText('p. 186 de 300 · 62%')).toBeTruthy()
  const barra = screen.getByRole('progressbar')
  expect(barra.getAttribute('aria-valuenow')).toBe('62')
  expect((container.querySelector('.progress > span') as HTMLElement).style.width).toBe('62%')
})

test('Progresso nunca mostra 100% antes do fim', () => {
  render(<Progresso paginaAtual={299} totalPaginas={300} />)
  expect(screen.getByText('p. 299 de 300 · 99%')).toBeTruthy()
})

test('Progresso com total zero não quebra', () => {
  render(<Progresso paginaAtual={5} totalPaginas={0} />)
  expect(screen.getByText('p. 0 de 0 · 0%')).toBeTruthy()
})

test('Coracao alterna e informa o novo valor', () => {
  const aoMudar = vi.fn()
  const { rerender } = render(<Coracao ativo={false} aoMudar={aoMudar} />)
  fireEvent.click(screen.getByRole('button', { name: 'favoritar' }))
  expect(aoMudar).toHaveBeenLastCalledWith(true)
  rerender(<Coracao ativo aoMudar={aoMudar} />)
  fireEvent.click(screen.getByRole('button', { name: 'remover dos favoritos' }))
  expect(aoMudar).toHaveBeenLastCalledWith(false)
})

test('Coracao sem aoMudar só mostra, sem botão', () => {
  render(<Coracao ativo />)
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.getByRole('img', { name: 'favorito' })).toBeTruthy()
})

test('Capa mostra o título e a esfera com órbita', () => {
  const { container } = render(<Capa titulo="dom casmurro" />)
  expect(screen.getByRole('img', { name: 'capa de dom casmurro' })).toBeTruthy()
  expect(container.textContent).toContain('dom casmurro')
  expect(container.querySelector('svg.logo')).toBeTruthy()
})

test('Capa mostra o selo de coração só quando é favorito', () => {
  const { container, rerender } = render(<Capa titulo="x" />)
  expect(container.querySelector('.capa__selo')).toBeNull()
  rerender(<Capa titulo="x" favorito />)
  expect(container.querySelector('.capa__selo')).toBeTruthy()
  expect(screen.getByRole('img', { name: 'capa de x, favorito' })).toBeTruthy()
})
