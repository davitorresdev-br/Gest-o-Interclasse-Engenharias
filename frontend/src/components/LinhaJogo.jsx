import { STATUS_PARTIDA, nomeModalidade } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import { agendaDoJogo, dataLonga, porData } from '../lib/equipe'
import Escudo, { NomeEquipe } from './Escudo'
import Icone from './Icone'

export default function LinhaJogo({ partida: p, onAbrir }) {
  const { equipe } = useEquipes()
  const agendada = p.status === STATUS_PARTIDA.AGENDADA
  const time = (id, meu, outro) => (
    <span className={`time ${p.status === STATUS_PARTIDA.ENCERRADA && meu > outro ? 'venceu' : ''}`}>
      <Escudo equipe={equipe(id)} />
      <NomeEquipe equipe={equipe(id)} />
      <span className="n">{agendada ? '' : meu}</span>
    </span>
  )
  const miolo = (
    <>
      <span className="grid gap-2">{time(p.timeA, p.placarA, p.placarB)}{time(p.timeB, p.placarB, p.placarA)}</span>
      <span className="min-w-[78px] whitespace-nowrap border-l-[0.5px] border-[var(--linha)] pl-3 text-[13px] leading-snug text-texto-2">{nomeModalidade(p.modalidade)}<br />{p.rodada}ª rodada</span>
    </>
  )
  const agenda = p.status !== STATUS_PARTIDA.ENCERRADA && (
    <span className="col-span-full flex items-center gap-3 text-[15px] font-medium">
      <span className="grid w-[30px] shrink-0 place-items-center text-destaque"><Icone nome="relogio" className="!h-5 !w-5" /></span>
      <span className={`min-w-0 break-words ${p.hora || p.local ? '' : 'font-normal text-texto-2'}`}>{agendaDoJogo(p)}</span>
    </span>
  )
  return onAbrir ? (
    <button type="button" className="jogo" data-jogo={p.id} onClick={() => onAbrir(p)}>{miolo}<Icone nome="seta" className="!h-4 !w-4 text-texto-2" />{agenda}</button>
  ) : (
    <div className="jogo" data-jogo={p.id}>{miolo}{agenda}</div>
  )
}

/** Partidas agrupadas por dia, na ordem recebida */
export function JogosPorDia({ partidas, onAbrir }) {
  return porData(partidas).map(([data, jogos]) => (
    <div key={data}>
      <h3 className="dia">{dataLonga(data)}</h3>
      <div className="lista">{jogos.map((p) => <LinhaJogo key={p.id} partida={p} onAbrir={onAbrir} />)}</div>
    </div>
  ))
}
