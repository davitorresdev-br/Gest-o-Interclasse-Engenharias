import Icone from './Icone'

export default function Passo({ valor, onChange, rotulo, grande = false, maximo = 999 }) {
  return (
    <span className={`passo ${grande ? 'grande' : ''}`}>
      <button type="button" aria-label={`Diminuir ${rotulo}`} disabled={valor <= 0} onClick={() => onChange(valor - 1)}><Icone nome="menos" /></button>
      <button type="button" aria-label={`Aumentar ${rotulo}`} disabled={valor >= maximo} onClick={() => onChange(valor + 1)}><Icone nome="mais" /></button>
    </span>
  )
}
