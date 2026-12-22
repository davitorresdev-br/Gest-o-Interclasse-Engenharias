import { useState } from 'react'
import { nomeModalidade } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import { partesDaEquipe } from '../lib/equipe'
import Escudo from './Escudo'
import { Marca } from './Icone'

/** Número que rola quando muda: sobe no gol, desce numa correção */
function Rolo({ valor }) {
  const [par, setPar] = useState({ de: null, para: valor })
  if (valor !== par.para) setPar({ de: par.para, para: valor })
  if (par.de === null) return par.para
  return (
    <span key={`${par.de}-${par.para}`} className={`rolo ${par.para < par.de ? 'desce' : ''}`}>
      <span className="sai">{par.de}</span><span className="entra">{par.para}</span>
    </span>
  )
}

export default function JogoAoVivo({ partida: p }) {
  const { equipe } = useEquipes()
  const [visto, setVisto] = useState({ a: p.placarA, b: p.placarB, gols: 0 })
  if (visto.a !== p.placarA || visto.b !== p.placarB) {
    setVisto({ a: p.placarA, b: p.placarB, gols: visto.gols + (p.placarA > visto.a || p.placarB > visto.b ? 1 : 0) })
  }
  const time = (id) => {
    const { curso, semestre } = partesDaEquipe(equipe(id))
    return (
      <div className="flex flex-col items-center text-center text-[15px] font-semibold lateral:text-[17px]">
        <span className="mb-2"><Escudo equipe={equipe(id)} grande claro /></span>
        {curso}
        {semestre && <span className="text-[13px] font-normal text-[#b9c4da]">{semestre}º semestre</span>}
      </div>
    )
  }
  return (
    <article className="vivo">
      <Marca className="fundo" />
      <div className="flex items-center justify-between text-[13px] font-medium text-[#b9c4da]">
        <span>{nomeModalidade(p.modalidade)} · {p.rodada}ª rodada</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-erro px-2.5 py-1 font-semibold text-white"><i className="ponto" />Ao vivo</span>
      </div>
      <div className="vivo-placar">
        {time(p.timeA)}
        <div className="vivo-num" role="img" aria-label={`${p.placarA} a ${p.placarB}`}>
          <Rolo valor={p.placarA} /><i className="h-[3px] w-3 rounded-sm bg-ouro" /><Rolo valor={p.placarB} />
        </div>
        {time(p.timeB)}
      </div>
      {p.local && <p className="mt-4 text-center text-[13px] font-medium text-[#b9c4da]">{p.local}</p>}
      <p className="sr-only" aria-live="polite">{p.placarA} a {p.placarB}</p>
      {visto.gols > 0 && <span key={visto.gols} className="brilho" />}
    </article>
  )
}
