export function Carregando({ linhas = 2, altura = 110 }) {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: linhas }, (_, i) => <div key={i} className="esqueleto" style={{ height: altura }} />)}
    </div>
  )
}

export function Vazio({ titulo, children }) {
  return (
    <div className="cx px-6 py-7 text-center text-[15px] text-texto-2">
      <p className="mb-1 text-[17px] font-semibold text-marinho">{titulo}</p>
      {children}
    </div>
  )
}

export function Falha({ mensagem, onTentar }) {
  return (
    <div role="alert" className="cx px-6 py-7 text-center text-[15px] text-texto-2">
      <p className="mb-1 text-[17px] font-semibold text-marinho">Não foi possível carregar</p>
      <p>{mensagem}</p>
      <button type="button" className="bt bt-claro mt-4" onClick={() => onTentar()}>Tentar novamente</button>
    </div>
  )
}
