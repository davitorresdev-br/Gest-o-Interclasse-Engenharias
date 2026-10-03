import { useId } from 'react'

export default function CampoSelecao({ rotulo, opcoes, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-marinho">{rotulo}</label>
      <select
        id={id}
        className="h-11 w-full cursor-pointer rounded-lg border border-borda bg-white px-3 text-sm text-marinho outline-none transition hover:border-cinza/50 focus:border-destaque focus:ring-4 focus:ring-destaque/15"
        {...props}
      >
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>{o.rotulo}</option>
        ))}
      </select>
    </div>
  )
}
