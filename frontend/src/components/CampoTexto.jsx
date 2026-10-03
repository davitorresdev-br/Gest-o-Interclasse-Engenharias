import { useId } from 'react'

export default function CampoTexto({ rotulo, erro, dica, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-marinho">{rotulo}</label>
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro || dica ? `${id}-msg` : undefined}
        className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-marinho outline-none transition placeholder:text-cinza/70 focus:border-destaque focus:ring-4 focus:ring-destaque/15 disabled:bg-fundo ${
          erro ? 'border-erro' : 'border-borda hover:border-cinza/50'
        }`}
        {...props}
      />
      {(erro || dica) && (
        <p id={`${id}-msg`} className={`mt-1.5 text-xs ${erro ? 'text-erro' : 'text-cinza'}`}>{erro || dica}</p>
      )}
    </div>
  )
}
