import { useId } from 'react'

export function Campo({ rotulo, ...props }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="label campo__rotulo" htmlFor={id}>{rotulo}</label>
      <input {...props} id={id} className="input" />
    </div>
  )
}

export function Seletor({ rotulo, opcoes, ...props }) {
  const id = useId()
  return (
    <div className="campo">
      <label className="label campo__rotulo" htmlFor={id}>{rotulo}</label>
      <select {...props} id={id} className="input">
        {opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
      </select>
    </div>
  )
}
