import { Logo } from './Logo'

type Props = { titulo: string; favorito?: boolean }

/** capa retangular: linha fina, cantos retos e a esfera com órbita em traço */
export function Capa({ titulo, favorito = false }: Props) {
  return (
    <div className="capa" role="img" aria-label={`capa de ${titulo}${favorito ? ', favorito' : ''}`}>
      <Logo variante="simbolo" largura={56} />
      <span className="capa__titulo title">{titulo}</span>
      {favorito && <span className="capa__selo heart-fav" aria-hidden="true">♥</span>}
    </div>
  )
}
