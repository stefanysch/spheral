type Props = {
  ativo: boolean
  aoMudar?: (ativo: boolean) => void
}

/** favorito é coração; a nota do livro é que é em estrelas */
export function Coracao({ ativo, aoMudar }: Props) {
  const simbolo = ativo ? '♥' : '♡'
  if (!aoMudar) {
    return <span className="coracao heart-fav" role="img" aria-label={ativo ? 'favorito' : 'não favorito'}>{simbolo}</span>
  }
  return (
    <button type="button" className="coracao coracao--botao heart-fav" aria-pressed={ativo} aria-label={ativo ? 'remover dos favoritos' : 'favoritar'} onClick={() => aoMudar(!ativo)}>
      {simbolo}
    </button>
  )
}
