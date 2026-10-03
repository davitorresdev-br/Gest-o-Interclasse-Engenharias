export default function TituloPagina({ titulo, sobretitulo, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {sobretitulo && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-destaque">{sobretitulo}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-marinho md:text-[28px]">{titulo}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  )
}
