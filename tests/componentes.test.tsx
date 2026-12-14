import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Botao } from '../src/components/Botao'
import { Campo } from '../src/components/Campo'
import { Seletor } from '../src/components/Seletor'
import { Abas } from '../src/components/Abas'
import { Cartao } from '../src/components/Cartao'
import { Estrelas } from '../src/components/Estrelas'

afterEach(cleanup)

const abas = [
  { id: 'todos', rotulo: 'todos', contagem: 12 },
  { id: 'favoritos', rotulo: 'favoritos', contagem: 3 },
  { id: 'abandonei', rotulo: 'abandonei', contagem: 0 },
]

test('botão não envia formulário por padrão e aceita a variante principal', () => {
  render(<><Botao>cancelar</Botao><Botao variante="principal">salvar</Botao></>)
  expect((screen.getByText('cancelar') as HTMLButtonElement).type).toBe('button')
  expect(screen.getByText('cancelar').className).toBe('btn')
  expect(screen.getByText('salvar').className).toBe('btn btn--primary')
})

test('campo e seletor são encontrados pelo rótulo', () => {
  render(<><Campo rotulo="título" /><Seletor rotulo="ordenar" opcoes={['recentes', 'a–z']} valor="recentes" aoMudar={() => {}} /></>)
  expect(screen.getByLabelText('título').className).toBe('input')
  expect(screen.getByLabelText('ordenar').textContent).toBe('recentes')
})

test('abas mostram contagem, inclusive zero, e marcam a ativa', () => {
  render(<Abas rotulo="filtros" abas={abas} ativa="favoritos" aoMudar={() => {}} />)
  expect(screen.getByRole('tab', { selected: true }).textContent).toBe('favoritos · 3')
  expect(screen.getByText('abandonei · 0')).toBeTruthy()
})

test('setas do teclado trocam de aba e dão a volta', () => {
  const aoMudar = vi.fn()
  render(<Abas rotulo="filtros" abas={abas} ativa="todos" aoMudar={aoMudar} />)
  fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'ArrowLeft' })
  expect(aoMudar).toHaveBeenLastCalledWith('abandonei')
  fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'ArrowRight' })
  expect(aoMudar).toHaveBeenLastCalledWith('favoritos')
})

test('cartão com costura', () => {
  const { container } = render(<Cartao costura>oi</Cartao>)
  expect((container.firstChild as HTMLElement).className).toBe('card card--stitch')
})

test.each<[number | undefined, number, number, string]>([
  // valor, estrelas cheias, meias estrelas, texto falado
  [3, 3, 0, '3'],
  [9, 5, 0, '5'],
  [-2, 0, 0, '0'],
  [2.5, 2, 1, '2,5'],
  [3.6, 3, 1, '3,5'],
  [3.2, 3, 0, '3'],
  [3.8, 4, 0, '4'],
  [0.5, 0, 1, '0,5'],
  [undefined, 0, 0, '0'],
  [NaN, 0, 0, '0'],
])('estrelas com valor %s mostram %i cheias e %i meia', (valor, cheias, meias, falado) => {
  const { container } = render(<Estrelas valor={valor} />)
  expect(container.querySelectorAll('.star')).toHaveLength(5)
  expect(container.querySelectorAll('.star:not(.star--empty):not(.star--half)')).toHaveLength(cheias)
  expect(container.querySelectorAll('.star--half')).toHaveLength(meias)
  expect(container.querySelectorAll('.star--empty')).toHaveLength(5 - cheias - meias)
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(`nota: ${falado} de 5`)
})

test('estrelas clicáveis têm um botão por estrela', () => {
  render(<Estrelas valor={0} aoMudar={() => {}} />)
  const nomes = screen.getAllByRole('button').map((botao) => botao.getAttribute('aria-label'))
  expect(nomes).toEqual(['1 estrela', '2 estrelas', '3 estrelas', '4 estrelas', '5 estrelas'])
})

test.each([
  // nota atual, estrela clicada, nova nota
  [0, '4 estrelas', 4],
  [4, '4 estrelas', 3.5],
  [3.5, '4 estrelas', 0],
  [0.5, '1 estrela', 0],
  [0, '1 estrela', 1],
  [3.5, '2 estrelas', 2],
  [1, '1 estrela', 0.5],
])('com nota %s, clicar em %s dá %s', (valor, nome, esperado) => {
  const aoMudar = vi.fn()
  render(<Estrelas valor={valor} aoMudar={aoMudar} />)
  fireEvent.click(screen.getByRole('button', { name: nome }))
  expect(aoMudar).toHaveBeenCalledWith(esperado)
})

test('estrelas clicáveis falam a nota atual e marcam a estrela dela', () => {
  render(<Estrelas valor={3.5} aoMudar={() => {}} />)
  expect(screen.getByRole('group', { name: 'nota do livro: 3,5 de 5' })).toBeTruthy()
  expect(screen.getByRole('button', { name: '4 estrelas' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('button', { name: '3 estrelas' }).getAttribute('aria-pressed')).toBe('false')
})
