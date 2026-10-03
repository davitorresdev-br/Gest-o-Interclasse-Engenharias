const tons = {
  erro: 'bg-erro-bg text-erro border-erro/25',
  sucesso: 'bg-sucesso-bg text-sucesso border-sucesso/25',
  info: 'bg-claro text-primario border-destaque/25',
  ouro: 'bg-ouro-claro text-[#7a5d0f] border-ouro/40',
}

export default function Aviso({ tom = 'info', children }) {
  return (
    <div role={tom === 'erro' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium ${tons[tom]}`}>
      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-current">
        <span className="text-[10px] font-bold leading-none text-white">{tom === 'sucesso' ? '✓' : '!'}</span>
      </span>
      <span>{children}</span>
    </div>
  )
}
