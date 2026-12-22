const tons = {
  erro: 'bg-erro-bg text-erro',
  sucesso: 'bg-sucesso-bg text-sucesso',
  info: 'bg-claro text-destaque',
  ouro: 'bg-ouro-bg text-ouro-texto',
}

export default function Aviso({ tom = 'info', children }) {
  return <div role={tom === 'erro' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-[15px] font-medium ${tons[tom]}`}>{children}</div>
}
