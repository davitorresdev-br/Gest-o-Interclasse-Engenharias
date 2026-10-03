const tons = {
  azul: 'bg-claro text-primario',
  verde: 'bg-sucesso-bg text-sucesso',
  vermelho: 'bg-erro-bg text-erro',
  ouro: 'bg-ouro text-marinho',
  ouroSuave: 'bg-ouro-claro text-[#8a6a12]',
  cinza: 'bg-fundo text-cinza border border-borda',
}

export default function Selo({ tom = 'azul', children, ponto = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tons[tom]} ${className}`}>
      {ponto && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {children}
    </span>
  )
}
