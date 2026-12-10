import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export function Campo({ rotulo, ...props }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="label campo__rotulo" htmlFor={id}>{rotulo}</label>
      <input {...props} id={id} className="input" />
    </div>
  )
}
