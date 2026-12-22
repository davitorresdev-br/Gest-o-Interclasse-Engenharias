import { partesDaEquipe } from '../lib/equipe'

/** Escudo da turma: a ponta em "V" vem da marca; dentro vai o semestre. O nome ao lado já diz o curso. */
export default function Escudo({ equipe, grande = false, claro = false }) {
  const { curso, semestre, tom } = partesDaEquipe(equipe)
  return (
    <span aria-hidden="true" style={{ '--tom': tom }} className={`escudo ${grande ? 'grande' : ''} ${claro ? 'claro' : ''}`}>
      {equipe ? (semestre ? `${semestre}º` : curso.charAt(0)) : '?'}
    </span>
  )
}

export function NomeEquipe({ equipe, extra }) {
  const { curso, semestre } = partesDaEquipe(equipe)
  const sub = [semestre && `${semestre}º semestre`, extra].filter(Boolean).join(' · ')
  return (
    <span className="min-w-0">
      <span className="nome block font-medium leading-tight">{curso}</span>
      {sub && <span className="block text-[13px] leading-tight text-texto-2">{sub}</span>}
    </span>
  )
}
