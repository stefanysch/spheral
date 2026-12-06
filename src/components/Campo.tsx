import { useId } from 'react'
import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react'

export function Campo({ rotulo, ...props }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="label campo__rotulo" htmlFor={id}>{rotulo}</label>
      <input {...props} id={id} className="input" />
    </div>
  )
}

export function Seletor({ rotulo, opcoes, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { rotulo: string; opcoes: string[] }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="label campo__rotulo" htmlFor={id}>{rotulo}</label>
      <select {...props} id={id} className="input">
        {opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
      </select>
    </div>
  )
}
