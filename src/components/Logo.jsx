// logo provisória: esfera com meridianos e uma órbita, só em traço
export function Logo({ tamanho = 160 }) {
  return (
    <svg className="logo" width={tamanho} height={tamanho} viewBox="0 0 160 160" aria-hidden="true">
      <g className="logo__esfera">
        <circle cx="80" cy="80" r="44" />
        <ellipse cx="80" cy="80" rx="20" ry="44" />
        <ellipse cx="80" cy="80" rx="44" ry="14" />
      </g>
      <g className="logo__orbita">
        <ellipse cx="80" cy="80" rx="74" ry="26" transform="rotate(-22 80 80)" />
        <circle className="logo__ponto" cx="148.6" cy="52.3" r="4" />
      </g>
    </svg>
  )
}
