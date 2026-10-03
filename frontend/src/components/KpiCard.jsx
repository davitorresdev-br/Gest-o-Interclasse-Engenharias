export default function KpiCard({ rotulo, valor, total, detalhe, tom = 'padrao' }) {
  const cores = { padrao: 'text-marinho', sucesso: 'text-sucesso', erro: 'text-erro', ouro: 'text-ouro' }
  return (
    <div className="relative overflow-hidden rounded-xl bg-white p-5 shadow-card">
      <span className="absolute inset-y-0 left-0 w-1 bg-destaque/70" />
      <p className="text-xs font-medium uppercase tracking-wider text-cinza">{rotulo}</p>
      <p className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${cores[tom]}`}>
        {valor}
        {total && <span className="text-lg font-semibold text-cinza">/{total}</span>}
      </p>
      {detalhe && <p className="mt-1 text-xs text-cinza">{detalhe}</p>}
    </div>
  )
}
