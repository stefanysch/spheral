export function Cartao({ costura = false, className = '', ...props }) {
  const classes = ['card', costura && 'card--stitch', className].filter(Boolean).join(' ')
  return <div {...props} className={classes} />
}
