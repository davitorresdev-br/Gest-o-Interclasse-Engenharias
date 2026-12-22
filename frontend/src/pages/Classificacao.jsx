import { useState } from 'react'
import Cabecalho from '../components/Cabecalho'
import Segmentado from '../components/Segmentado'
import Escudo, { NomeEquipe } from '../components/Escudo'
import { Carregando, Falha, Vazio } from '../components/Estado'
import { MODALIDADES } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import useDados from '../hooks/useDados'
import useAoVivo from '../hooks/useAoVivo'
import { partesDaEquipe } from '../lib/equipe'
import * as api from '../services/api'

const legenda = (e) => { const { curso, semestre } = partesDaEquipe(e); return semestre ? `${curso} · ${semestre}º semestre` : curso }

const COLUNAS = [
  { id: 'j', titulo: 'J', nome: 'Jogos' },
  { id: 'v', titulo: 'V', nome: 'Vitórias' },
  { id: 'e', titulo: 'E', nome: 'Empates', so: 'futsal' },
  { id: 'd', titulo: 'D', nome: 'Derrotas' },
  { id: 'sg', titulo: 'SG', nome: 'Saldo', valor: (l) => { const s = l.pro - l.contra; return s > 0 ? `+${s}` : s } },
  { id: 'pts', titulo: 'P', nome: 'Pontos', forte: true },
]

function Tabela({ linhas, modalidade }) {
  const { equipe } = useEquipes()
  const colunas = COLUNAS.filter((c) => !c.so || c.so === modalidade)
  return (
    <div className="lista">
      <table className="w-full table-fixed text-[15px] tabular-nums">
        <thead>
          <tr className="text-[13px] text-texto-2">
            <th scope="col" className="w-7 py-2.5 pl-2"><span className="sr-only">Posição</span></th>
            <th scope="col" className="text-left font-medium">Equipe</th>
            {colunas.map((c) => <th key={c.id} scope="col" className="w-6 text-center font-medium [&:nth-last-child(2)]:w-8 last:w-9 last:pr-2 lateral:!w-14"><abbr title={c.nome} className="no-underline">{c.titulo}</abbr></th>)}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={l.equipeId} className="border-t-[0.5px] border-[var(--linha)]">
              <td className="pl-2 text-center font-semibold">{i + 1}</td>
              <td className="py-2.5 pr-1">
                <span className="flex items-center gap-2"><Escudo equipe={equipe(l.equipeId)} /><NomeEquipe equipe={equipe(l.equipeId)} /></span>
              </td>
              {colunas.map((c) => <td key={c.id} className={`text-center last:pr-2 ${c.forte ? 'text-[17px] font-bold' : 'text-texto-2'}`}>{c.valor ? c.valor(l) : l[c.id]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Classificacao() {
  const { equipe } = useEquipes()
  const [modalidade, setModalidade] = useState(MODALIDADES[0].id)
  const { dados, erro, carregando, recarregar } = useDados(() => api.obterEstatisticas())
  useAoVivo(() => recarregar({ silencioso: true }))
  const linhas = (dados?.classificacao ?? []).filter((c) => c.modalidade === modalidade)

  return (
    <>
      <Cabecalho titulo="Classificação" sub="Só contam partidas encerradas" />
      <Segmentado opcoes={MODALIDADES} valor={modalidade} onChange={setModalidade} rotulo="Modalidade" className="mb-5 lateral:max-w-[260px]" />
      {carregando && <Carregando linhas={1} altura={300} />}
      {erro && !dados && <Falha mensagem={erro} onTentar={recarregar} />}
      {dados && (
        <>
          {linhas.length ? <Tabela linhas={linhas} modalidade={modalidade} /> : <Vazio titulo="Nenhuma equipe inscrita">A tabela aparece quando a primeira equipe for criada.</Vazio>}
          <p className="mx-4 mb-7 mt-2 text-[13px] text-texto-2">
            Vitória vale 3 pontos{modalidade === 'futsal' ? ' e empate, 1' : ''}. Desempate: vitórias e depois saldo de {modalidade === 'futsal' ? 'gols' : 'sets'}.
          </p>
          <div className="colunas">
            <section className="mb-7">
              <h2 className="secao">Destaques</h2>
              {dados.destaques.length === 0 ? <Vazio titulo="Ainda sem destaques">Aparecem aqui quando o Comitê publicar.</Vazio> : (
                <ol className="lista">
                  {dados.destaques.map((d, i) => (
                    <li key={`${d.nome}-${i}`} className="relative">
                      <div className="linha">
                        <span className="w-5 text-center font-semibold text-texto-2">{i + 1}</span>
                        <Escudo equipe={equipe(d.equipeId)} />
                        <span className="min-w-0"><span className="block font-medium leading-tight">{d.nome}</span><span className="text-[13px] text-texto-2">{legenda(equipe(d.equipeId))}</span></span>
                        <strong className="ml-auto shrink-0 font-semibold">{d.marca}</strong>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <section>
              <h2 className="secao">Números do campeonato</h2>
              <dl className="lista">
                {dados.kpis.map((k) => (
                  <div key={k.id} className="linha">
                    <dt><span className="block leading-tight">{k.rotulo}</span><span className="text-[13px] text-texto-2">{k.detalhe}</span></dt>
                    <dd className="ml-auto font-semibold tabular-nums">{k.valor}{k.total && ` de ${k.total}`}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}
    </>
  )
}
