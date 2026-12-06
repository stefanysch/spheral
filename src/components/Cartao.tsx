import type { HTMLAttributes } from 'react'

type Props = HTMLAttributes<HTMLDivElement> & { costura?: boolean }

export function Cartao({ costura = false, className = '', ...props }: Props) {
  const classes = ['card', costura && 'card--stitch', className].filter(Boolean).join(' ')
  return <div {...props} className={classes} />
}
