const fundos = ['#10449E', '#0C2453', '#2A6FE1', '#1F5FAF', '#173A7A']

export const iniciais = (nome = '') =>
  nome.split(' ').filter(Boolean).filter((_, i, a) => i === 0 || i === a.length - 1).map((p) => p[0]).join('').toUpperCase()

export default function Avatar({ nome, foto, tamanho = 36 }) {
  const cor = fundos[[...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % fundos.length]
  return foto ? (
    <img src={foto} alt={nome} style={{ width: tamanho, height: tamanho }} className="shrink-0 rounded-full object-cover ring-2 ring-white" />
  ) : (
    <span style={{ width: tamanho, height: tamanho, background: cor, fontSize: tamanho * 0.36 }} className="grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white" aria-hidden>
      {iniciais(nome)}
    </span>
  )
}
