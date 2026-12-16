import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FolhaAnotacao } from '../src/components/FolhaAnotacao'
import { Intensidade } from '../src/components/Intensidade'

afterEach(cleanup)

test('Intensidade só leitura fala "intensidade: 3 de 5"', () => {
  const { container } = render(<Intensidade valor={3} />)
  expect(screen.getByRole('img', { name: 'intensidade: 3 de 5' })).toBeTruthy()
  expect(container.querySelectorAll('.intensidade__quadrado--cheio')).toHaveLength(3)
})

test('Intensidade só leitura sem valor diz que não foi marcada', () => {
  const { container } = render(<Intensidade valor={null} />)
  expect(screen.getByRole('img', { name: 'intensidade: não marcada' })).toBeTruthy()
  expect(container.querySelectorAll('.intensidade__quadrado--cheio')).toHaveLength(0)
})

test('Intensidade clicável marca o botão escolhido e avisa o valor ao clicar', () => {
  const aoMudar = vi.fn()
  const { container } = render(<Intensidade valor={2} aoMudar={aoMudar} />)
  expect(screen.getByRole('group', { name: 'intensidade' })).toBeTruthy()
  expect(screen.getByRole('button', { name: '2' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('button', { name: '3' }).getAttribute('aria-pressed')).toBe('false')
  expect(container.querySelectorAll('.intensidade__quadrado--cheio')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: '4' }))
  expect(aoMudar).toHaveBeenCalledWith(4)
})

test('Intensidade clicável: clicar no valor já marcado desmarca', () => {
  const aoMudar = vi.fn()
  render(<Intensidade valor={4} aoMudar={aoMudar} />)
  fireEvent.click(screen.getByRole('button', { name: '4' }))
  expect(aoMudar).toHaveBeenCalledWith(null)
})

test('Intensidade clicável sem valor não tem nenhum botão marcado', () => {
  render(<Intensidade valor={null} aoMudar={() => {}} />)
  for (const n of ['1', '2', '3', '4', '5']) {
    expect(screen.getByRole('button', { name: n }).getAttribute('aria-pressed')).toBe('false')
  }
})

test('FolhaAnotacao mostra cabeçalho, texto e intensidade', () => {
  render(<FolhaAnotacao tipo="trecho" pagina={42} texto={'linha um\nlinha dois'} intensidade={4} />)
  expect(screen.getByText('p. 42 · trecho')).toBeTruthy()
  const texto = screen.getByText((_c, el) => el?.className === 'folha-anotacao__texto')
  expect(texto.textContent).toBe('linha um\nlinha dois')
  expect(screen.getByRole('img', { name: 'intensidade: 4 de 5' })).toBeTruthy()
})

test('FolhaAnotacao sem texto mostra o texto de apoio', () => {
  render(<FolhaAnotacao tipo="anotação" pagina={1} texto="   " intensidade={null} />)
  expect(screen.getByText('sua anotação aparece aqui')).toBeTruthy()
})

test('FolhaAnotacao sem página não mostra "p."', () => {
  render(<FolhaAnotacao tipo="palavra nova" pagina={null} texto="efêmero" intensidade={null} />)
  expect(screen.getByText('palavra nova')).toBeTruthy()
  expect(screen.queryByText(/p\./)).toBeNull()
})

test('FolhaAnotacao sem intensidade não mostra o marcador de intensidade', () => {
  render(<FolhaAnotacao tipo="trecho" pagina={3} texto="x" intensidade={null} />)
  expect(screen.queryByRole('img', { name: /intensidade/ })).toBeNull()
})
