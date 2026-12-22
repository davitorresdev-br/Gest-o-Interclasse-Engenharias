import { useId } from 'react'
import Icone from './Icone'

export default function CampoSelecao({ rotulo, opcoes, erro, dica, className = '', ...props }) {
  const id = useId()
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1.5 ml-1 block text-[15px] font-medium">{rotulo}</label>
      <div className="relative">
        <select id={id} aria-invalid={!!erro} aria-describedby={erro || dica ? `${id}-msg` : undefined} className="campo cursor-pointer appearance-none truncate pr-10" {...props}>
          {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
        </select>
        <Icone nome="seta" className="pointer-events-none absolute right-3 top-4 !h-4 !w-4 rotate-90 text-texto-2" />
      </div>
      {(erro || dica) && <p id={`${id}-msg`} className={`ml-1 mt-1.5 text-[13px] ${erro ? 'text-erro' : 'text-texto-2'}`}>{erro || dica}</p>}
    </div>
  )
}
