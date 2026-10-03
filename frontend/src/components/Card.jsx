export default function Card({ titulo, acao, children, className = '', semPadding = false }) {
  return (
    <section className={`rounded-2xl bg-white shadow-card ${className}`}>
      {(titulo || acao) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borda px-6 py-4">
          {titulo && <h2 className="text-base font-semibold text-marinho">{titulo}</h2>}
          {acao}
        </div>
      )}
      <div className={semPadding ? '' : 'p-6'}>{children}</div>
    </section>
  )
}
