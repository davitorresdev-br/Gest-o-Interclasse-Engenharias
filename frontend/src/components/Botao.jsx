const variantes = { primario: 'bt-cheio', secundario: 'bt-claro', cinza: 'bt-cinza', perigo: 'bt-perigo' }

export default function Botao({ variante = 'primario', carregando = false, className = '', children, disabled, type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || carregando} className={`bt ${variantes[variante]} ${className}`} {...props}>
      {carregando && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {children}
    </button>
  )
}
