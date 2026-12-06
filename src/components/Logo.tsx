// logo oficial do spheral. a cor vem do tema (`--accent`), via currentColor.
const LETRAS: [number, string][] = [
  [0, 'M52 48C46 41 38 38 30 38C16 38 8 46 8 54C8 64 18 67 30 70C44 73 52 77 52 87C52 97 42 102 30 102C20 102 12 98 6 91'],
  [70, 'M8 40V140M8 70C8 52 18 40 36 40C52 40 62 52 62 70C62 88 52 100 36 100C18 100 8 88 8 70'],
  [146, 'M8 0V100M8 70C8 50 20 40 34 40C48 40 54 50 54 66V100'],
  [220, 'M8 70H56C56 52 46 40 32 40C16 40 8 54 8 70C8 88 18 100 33 100C45 100 53 94 57 87'],
  [294, 'M8 40V100M8 66C8 50 18 40 34 40C40 40 45 41 50 44'],
  [360, 'M58 40V100M58 70C58 52 48 40 32 40C16 40 6 52 6 70C6 88 16 100 32 100C48 100 58 88 58 70'],
  [438, 'M8 0V100'],
]
import type { ReactElement } from 'react'

export type VarianteLogo = 'vertical' | 'horizontal' | 'simbolo'

const FAISCA = 'M0 -1C.12 -.28 .28 -.12 1 0C.28 .12 .12 .28 0 1C-.12 .28 -.28 .12 -1 0C-.28 -.12 -.12 -.28 0 -1Z'

function Simbolo({ traco = 3 }: { traco?: number }) {
  return (
    <>
      <g fill="none" stroke="currentColor" strokeWidth={traco} strokeLinecap="round">
        <circle cx="32" cy="32" r="15" />
        <ellipse cx="32" cy="32" rx="29" ry="10" transform="rotate(-24 32 32)" />
      </g>
      <path transform="translate(52 13) scale(6)" d={FAISCA} fill="currentColor" />
    </>
  )
}

function Letras({ transform }: { transform: string }) {
  return (
    <g className="logo__letras" transform={transform} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
      {LETRAS.map(([x, d]) => <path key={x} transform={`translate(${x} 0)`} d={d} />)}
    </g>
  )
}

const VARIANTES: Record<VarianteLogo, { caixa: string; corpo: ReactElement }> = {
  vertical: {
    caixa: '-10 -6 474 340',
    corpo: (
      <>
        <g transform="translate(150.2 0) scale(2.4)"><Simbolo traco={2.6} /></g>
        <Letras transform="translate(0 184)" />
      </>
    ),
  },
  horizontal: {
    caixa: '-6 -6 615 162',
    corpo: (
      <>
        <g transform="translate(0 13) scale(1.8)"><Simbolo /></g>
        <Letras transform="translate(149 4)" />
      </>
    ),
  },
  simbolo: { caixa: '0 0 64 64', corpo: <Simbolo /> },
}

export function Logo({ variante = 'vertical', largura = 360 }: { variante?: VarianteLogo; largura?: number }) {
  const { caixa, corpo } = VARIANTES[variante]
  return (
    <svg className="logo" xmlns="http://www.w3.org/2000/svg" viewBox={caixa} width={largura} role="img" aria-label="spheral">
      {corpo}
    </svg>
  )
}
