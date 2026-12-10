import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Seletor } from '../src/components/Seletor'

afterEach(cleanup)

const OPCOES = ['lendo', 'quero ler', 'lido']
const montar = (aoMudar = vi.fn(), valor = 'quero ler') => {
  render(<Seletor rotulo="situação" opcoes={OPCOES} valor={valor} aoMudar={aoMudar} />)
  return { aoMudar, botao: screen.getByRole('combobox', { name: 'situação' }) }
}
const tecla = (el: Element, key: string) => fireEvent.keyDown(el, { key })

test('mostra o valor e começa fechado', () => {
  const { botao } = montar()
  expect(botao.textContent).toBe('quero ler')
  expect(botao.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('listbox')).toBeNull()
})

test('clicar abre a lista, com a opção atual marcada, e escolher avisa e fecha', () => {
  const { botao, aoMudar } = montar()
  fireEvent.click(botao)
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(OPCOES)
  expect(screen.getByRole('option', { selected: true }).textContent).toBe('quero ler')
  fireEvent.click(screen.getByRole('option', { name: 'lido' }))
  expect(aoMudar).toHaveBeenCalledWith('lido')
  expect(screen.queryByRole('listbox')).toBeNull()
})

test('escolher a opção que já está marcada não avisa mudança', () => {
  const { botao, aoMudar } = montar()
  fireEvent.click(botao)
  fireEvent.click(screen.getByRole('option', { name: 'quero ler' }))
  expect(aoMudar).not.toHaveBeenCalled()
})

test('teclado: setas andam, enter escolhe', () => {
  const { botao, aoMudar } = montar()
  tecla(botao, 'ArrowDown')
  expect(screen.getByRole('listbox')).toBeTruthy()
  tecla(botao, 'ArrowDown')
  expect(botao.getAttribute('aria-activedescendant')).toBe(screen.getByRole('option', { name: 'lido' }).id)
  tecla(botao, 'Enter')
  expect(aoMudar).toHaveBeenCalledWith('lido')
})

test('esc fecha a lista sem mudar e sem fechar a janela em volta', () => {
  const fora = vi.fn()
  const aoMudar = vi.fn()
  render(<div onKeyDown={fora}><Seletor rotulo="situação" opcoes={OPCOES} valor="lendo" aoMudar={aoMudar} /></div>)
  const botao = screen.getByRole('combobox')
  fireEvent.click(botao)
  tecla(botao, 'Escape')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(aoMudar).not.toHaveBeenCalled()
  expect(fora).not.toHaveBeenCalled()
})

test('sair do seletor fecha a lista', () => {
  const { botao } = montar()
  fireEvent.click(botao)
  fireEvent.blur(botao)
  expect(screen.queryByRole('listbox')).toBeNull()
})
