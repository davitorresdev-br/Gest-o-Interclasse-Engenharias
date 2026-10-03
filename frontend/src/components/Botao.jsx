const variantes = {
  primario: 'bg-primario text-white hover:bg-primario-escuro',
  secundario: 'border border-borda bg-white text-marinho hover:border-destaque hover:text-primario',
  ouro: 'bg-ouro text-marinho hover:bg-[#b88f22]',
  perigo: 'bg-erro text-white hover:bg-[#c23434]',
  fantasma: 'text-white/85 hover:bg-white/10 hover:text-white',
}

export default function Botao({ variante = 'primario', carregando = false, className = '', children, disabled, type = 'button', ...props }) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destaque disabled:cursor-not-allowed disabled:opacity-55 ${variantes[variante]} ${className}`}
      {...props}
    >
      {carregando && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {children}
    </button>
  )
}
