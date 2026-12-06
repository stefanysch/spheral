import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Botao } from '../src/components/Botao'
import { Campo, Seletor } from '../src/components/Campo'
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
  render(<><Campo rotulo="título" /><Seletor rotulo="ordenar" opcoes={['recentes', 'a–z']} /></>)
  expect(screen.getByLabelText('título').className).toBe('input')
  expect((screen.getByLabelText('ordenar') as HTMLSelectElement).options).toHaveLength(2)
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

test.each([[3, 3], [9, 5], [-2, 0], [3.6, 4], [undefined, 0], [NaN, 0]])(
  'estrelas com valor %s enchem %i de 5',
  (valor, cheias) => {
    const { container } = render(<Estrelas valor={valor} />)
    expect(container.querySelectorAll('.star')).toHaveLength(5)
    expect(container.querySelectorAll('.star:not(.star--empty)')).toHaveLength(cheias)
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(`nota: ${cheias} de 5`)
  },
)

test('estrelas clicáveis informam a nota escolhida', () => {
  const aoMudar = vi.fn()
  render(<Estrelas valor={1} aoMudar={aoMudar} />)
  fireEvent.click(screen.getByLabelText('4 estrelas'))
  expect(aoMudar).toHaveBeenCalledWith(4)
})
