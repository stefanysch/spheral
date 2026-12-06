import { useEffect, useState } from 'react'

type Props = { valor: number; decimais?: number }

const semAnimacao = () =>
  typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// número que sobe até o valor final ao aparecer (sem animação se a pessoa prefere menos movimento)
export function Numero({ valor, decimais = 0 }: Props) {
  const [atual, setAtual] = useState(semAnimacao() ? valor : 0)

  useEffect(() => {
    if (semAnimacao()) {
      setAtual(valor)
      return
    }
    const inicio = performance.now()
    let quadro = 0
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / 900)
      setAtual(valor * (1 - Math.pow(1 - t, 3)))
      if (t < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor])

  return <>{atual.toLocaleString('pt-BR', { minimumFractionDigits: decimais, maximumFractionDigits: decimais })}</>
}
