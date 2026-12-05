export function Botao({ variante = 'secundario', className = '', ...props }) {
  const classes = ['btn', variante === 'principal' && 'btn--primary', className].filter(Boolean).join(' ')
  return <button type="button" {...props} className={classes} />
}
