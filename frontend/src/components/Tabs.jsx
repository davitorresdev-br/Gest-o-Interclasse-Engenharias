export default function Tabs({ opcoes, ativa, onChange, rotulo = 'Abas' }) {
  return (
    <div role="tablist" aria-label={rotulo} className="flex flex-wrap gap-2">
      {opcoes.map((op) => {
        const selecionada = op.id === ativa
        return (
          <button
            key={op.id}
            type="button"
            role="tab"
            aria-selected={selecionada}
            onClick={() => onChange(op.id)}
            className={`h-10 rounded-[20px] px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque ${
              selecionada
                ? 'bg-primario text-white shadow-[0_2px_8px_rgba(16,68,158,0.3)]'
                : 'border border-borda bg-white text-marinho hover:border-destaque hover:text-primario'
            }`}
          >
            {op.nome}
          </button>
        )
      })}
    </div>
  )
}
