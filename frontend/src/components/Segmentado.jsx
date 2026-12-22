import usePilula from '../hooks/usePilula'

export default function Segmentado({ opcoes, valor, onChange, rotulo, className = '' }) {
  const ref = usePilula()
  return (
    <div ref={ref} role="group" aria-label={rotulo} className={`seg ${className}`}>
      <i className="pilula" />
      {opcoes.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === valor} onClick={() => onChange(o.id)}>{o.nome}</button>
      ))}
    </div>
  )
}
