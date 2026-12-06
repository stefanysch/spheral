import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'principal' | 'secundario'
}

export function Botao({ variante = 'secundario', className = '', ...props }: Props) {
  const classes = ['btn', variante === 'principal' && 'btn--primary', className].filter(Boolean).join(' ')
  return <button type="button" {...props} className={classes} />
}
