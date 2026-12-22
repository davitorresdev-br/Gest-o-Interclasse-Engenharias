import { useId, useState } from 'react'

export default function CampoTexto({ rotulo, erro, dica, className = '', type = 'text', ...props }) {
  const id = useId()
  const [mostrar, setMostrar] = useState(false)
  const senha = type === 'password'
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1.5 ml-1 block text-[15px] font-medium">{rotulo}</label>
      <div className="relative">
        <input
          id={id}
          type={senha && mostrar ? 'text' : type}
          aria-invalid={!!erro}
          aria-describedby={erro || dica ? `${id}-msg` : undefined}
          className={`campo ${senha ? 'pr-24' : ''}`}
          {...props}
        />
        {senha && (
          <button type="button" aria-pressed={mostrar} aria-label="Mostrar senha" onClick={() => setMostrar((v) => !v)} className="absolute right-1 top-0.5 min-h-11 px-3 text-[15px] text-destaque">
            {mostrar ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {(erro || dica) && <p id={`${id}-msg`} className={`ml-1 mt-1.5 text-[13px] ${erro ? 'text-erro' : 'text-texto-2'}`}>{erro || dica}</p>}
    </div>
  )
}
