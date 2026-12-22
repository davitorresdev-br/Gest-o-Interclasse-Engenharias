import { useState } from 'react'
import Cabecalho from '../components/Cabecalho'
import Segmentado from '../components/Segmentado'
import Escudo, { NomeEquipe } from '../components/Escudo'
import Painel from '../components/Painel'
import Passo from '../components/Passo'
import Botao from '../components/Botao'
import CampoSelecao from '../components/CampoSelecao'
import { Carregando, Falha, Vazio } from '../components/Estado'
import { MODALIDADES, nomeModalidade } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import useDados from '../hooks/useDados'
import useAoVivo from '../hooks/useAoVivo'
import { nomeCurto } from '../lib/equipe'
import * as api from '../services/api'

function Semifinal({ titulo, a, b }) {
  const { equipe } = useEquipes()
  const time = (t) => (
    <div className="linha">
      <Escudo equipe={equipe(t.equipeId)} />
      <NomeEquipe equipe={equipe(t.equipeId)} />
      <span className="ml-auto text-right"><strong className="font-semibold">{t.pos}º lugar</strong><span className="block text-[13px] text-texto-2">{t.pts} {t.pts === 1 ? 'ponto' : 'pontos'}</span></span>
    </div>
  )
  return (
    <section className="mb-6">
      <h2 className="secao">{titulo}</h2>
      <div className="lista">{time(a)}{time(b)}</div>
    </section>
  )
}

function Simulador({ tabela }) {
  const { equipe } = useEquipes()
  const [lados, setLados] = useState({ a: 0, b: Math.min(3, tabela.length - 1) })
  const [placar, setPlacar] = useState({ a: 0, b: 0 })
  const nome = (l) => nomeCurto(equipe(tabela[lados[l]].equipeId))
  const opcoes = tabela.map((t, i) => ({ valor: i, rotulo: `${t.pos}º · ${nomeCurto(equipe(t.equipeId))}` }))
  const lado = (l) => (
    <div className="cx flex min-w-0 flex-col items-center gap-2 p-3">
      <Escudo equipe={equipe(tabela[lados[l]].equipeId)} />
      <span className="text-[15px] font-semibold">{nome(l)}</span>
      <output className="text-[56px] font-bold leading-none tabular-nums">{placar[l]}</output>
      <Passo grande valor={placar[l]} maximo={99} onChange={(v) => setPlacar({ ...placar, [l]: v })} rotulo={`placar de ${nome(l)}`} />
    </div>
  )
  const texto = lados.a === lados.b ? 'Escolha duas equipes diferentes.' : placar.a === placar.b ? 'Empate' : `${nome(placar.a > placar.b ? 'a' : 'b')} venceria o confronto`
  return (
    <>
      <div className="mb-4 grid gap-3">
        {['a', 'b'].map((l) => <CampoSelecao key={l} rotulo={`Equipe ${l.toUpperCase()}`} value={lados[l]} opcoes={opcoes} onChange={(e) => setLados({ ...lados, [l]: Number(e.target.value) })} />)}
      </div>
      <div className="grid grid-cols-2 gap-2.5">{lado('a')}{lado('b')}</div>
      <p role="status" className="mt-5 text-center text-[20px] font-semibold">{texto}</p>
    </>
  )
}

export default function Chaves() {
  const [modalidade, setModalidade] = useState(MODALIDADES[0].id)
  const [simulando, setSimulando] = useState(false)
  const { dados, erro, carregando, recarregar } = useDados(() => api.obterEstatisticas())
  useAoVivo(() => recarregar({ silencioso: true }))
  const tabela = (dados?.classificacao ?? []).filter((c) => c.modalidade === modalidade).map((c, i) => ({ ...c, pos: i + 1 }))
  const [p1, p2, p3, p4] = tabela

  return (
    <>
      <Cabecalho titulo="Chaves" sub="Se a fase de grupos terminasse hoje" />
      <Segmentado opcoes={MODALIDADES} valor={modalidade} onChange={setModalidade} rotulo="Modalidade" className="mb-5 lateral:max-w-[260px]" />
      {carregando && <Carregando linhas={2} altura={140} />}
      {erro && !dados && <Falha mensagem={erro} onTentar={recarregar} />}
      {dados && (p4 ? (
        <>
          <div className="colunas"><Semifinal titulo="Semifinal 1" a={p1} b={p4} /><Semifinal titulo="Semifinal 2" a={p2} b={p3} /></div>
          <p className="mx-4 mb-6 text-[13px] text-texto-2">Os vencedores fazem a final. Os confrontos mudam conforme os resultados da fase de grupos.</p>
        </>
      ) : (
        <div className="mb-6"><Vazio titulo="Chaves ainda não definidas">{nomeModalidade(modalidade)} tem {tabela.length} {tabela.length === 1 ? 'equipe inscrita' : 'equipes inscritas'}. São necessárias pelo menos 4.</Vazio></div>
      ))}
      {tabela.length >= 2 && <Botao variante="secundario" className="w-full lateral:w-auto" onClick={() => setSimulando(true)}>Simular um confronto</Botao>}
      <Painel aberto={simulando} onFechar={() => setSimulando(false)} fechar="Fechar" titulo="Simulador" sub="Só para brincar: nada é gravado">
        <Simulador tabela={tabela} />
      </Painel>
    </>
  )
}
