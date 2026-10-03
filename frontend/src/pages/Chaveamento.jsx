import { useState } from 'react'
import Card from '../components/Card'
import CampoSelecao from '../components/CampoSelecao'
import Botao from '../components/Botao'
import Selo from '../components/Selo'
import TituloPagina from '../components/TituloPagina'
import { MODALIDADES, nomeModalidade } from '../data/constantes'
import { classificacao } from '../data/estatisticas'
import { equipes } from '../data/equipes'

const nomeEquipe = (id) => equipes.find((e) => e.id === id)?.nome

function Confronto({ titulo, a, b, destaque }) {
  const linha = (pos, eq) => (
    <div className="flex items-center gap-3">
      <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${destaque ? 'bg-white/15 text-white' : 'bg-claro text-primario'}`}>{pos}º</span>
      <div className="min-w-0">
        <p className="truncate font-semibold">{nomeEquipe(eq.equipeId)}</p>
        <p className={`text-xs ${destaque ? 'text-white/65' : 'text-cinza'}`}>{eq.pts} pts · {eq.v}V {eq.d}D</p>
      </div>
    </div>
  )
  return (
    <article className={`relative overflow-hidden rounded-2xl p-6 shadow-card ${destaque ? 'bg-primario text-white' : 'border border-borda bg-white text-marinho'}`}>
      <div className="mb-6 flex items-center justify-between">
        <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${destaque ? 'text-white/70' : 'text-cinza'}`}>{titulo}</p>
        {destaque && <Selo tom="ouro">★ Melhor campanha</Selo>}
      </div>
      <div className="space-y-4">
        {linha(a.pos, a)}
        <div className="flex items-center gap-3">
          <span className={`h-px flex-1 ${destaque ? 'bg-white/20' : 'bg-borda'}`} />
          <span className={`text-xs font-bold ${destaque ? 'text-ouro' : 'text-destaque'}`}>VS</span>
          <span className={`h-px flex-1 ${destaque ? 'bg-white/20' : 'bg-borda'}`} />
        </div>
        {linha(b.pos, b)}
      </div>
    </article>
  )
}

export default function Chaveamento() {
  const [modalidade, setModalidade] = useState('futsal')
  const [placar, setPlacar] = useState({ a: '', b: '' })
  const [resultado, setResultado] = useState(null)

  const tabela = classificacao.filter((c) => c.modalidade === modalidade).sort((x, y) => y.pts - x.pts).map((c, i) => ({ ...c, pos: i + 1 }))
  const [p1, p2, p3, p4] = tabela
  const [simA, setSimA] = useState(0)
  const [simB, setSimB] = useState(3)

  function trocarModalidade(v) {
    setModalidade(v); setResultado(null); setPlacar({ a: '', b: '' }); setSimA(0); setSimB(3)
  }

  // Simulação puramente visual: nada é gravado
  function simular(e) {
    e.preventDefault()
    if (placar.a === '' || placar.b === '') return setResultado({ erro: 'Preencha os dois placares.' })
    const a = Number(placar.a), b = Number(placar.b)
    const ea = nomeEquipe(tabela[simA].equipeId), eb = nomeEquipe(tabela[simB].equipeId)
    setResultado(a === b ? { texto: `Empate entre ${ea} e ${eb}`, tom: 'empate' } : { texto: `${a > b ? ea : eb} venceria o confronto`, tom: 'vitoria' })
  }

  const opcoesEquipe = tabela.map((t, i) => ({ valor: i, rotulo: `${t.pos}º · ${nomeEquipe(t.equipeId)}` }))
  const inputPlacar = 'h-20 w-24 rounded-xl border border-borda bg-fundo text-center text-4xl font-bold tabular-nums text-marinho outline-none transition focus:border-destaque focus:bg-white focus:ring-4 focus:ring-destaque/15'

  return (
    <>
      <TituloPagina sobretitulo="Fase eliminatória" titulo={`Chaveamento — ${nomeModalidade(modalidade)}`}>
        <CampoSelecao rotulo="Modalidade" className="w-48" value={modalidade} onChange={(e) => trocarModalidade(e.target.value)} opcoes={MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome }))} />
      </TituloPagina>

      {tabela.length >= 4 && (
        <div className="grid gap-6 md:grid-cols-2">
          <Confronto titulo="Semifinal 1 · 1º x 4º" a={p1} b={p4} destaque />
          <Confronto titulo="Semifinal 2 · 2º x 3º" a={p2} b={p3} />
        </div>
      )}

      <Card titulo="Simulador de Confronto" acao={<Selo tom="cinza">Apenas visual · não grava resultado</Selo>} className="mt-8">
        <form onSubmit={simular} className="space-y-6">
          <div className="grid items-end gap-6 md:grid-cols-[1fr_auto_1fr]">
            <div className="flex flex-col items-center gap-3 md:flex-row md:justify-end">
              <CampoSelecao rotulo="Equipe A" className="w-full md:max-w-60" value={simA} onChange={(e) => { setSimA(Number(e.target.value)); setResultado(null) }} opcoes={opcoesEquipe} />
              <label className="sr-only" htmlFor="placar-a">Placar da equipe A</label>
              <input id="placar-a" type="number" min="0" value={placar.a} onChange={(e) => setPlacar({ ...placar, a: e.target.value })} className={inputPlacar} placeholder="0" />
            </div>
            <span className="self-center text-center text-lg font-black tracking-widest text-destaque md:pb-6">VS</span>
            <div className="flex flex-col-reverse items-center gap-3 md:flex-row">
              <label className="sr-only" htmlFor="placar-b">Placar da equipe B</label>
              <input id="placar-b" type="number" min="0" value={placar.b} onChange={(e) => setPlacar({ ...placar, b: e.target.value })} className={inputPlacar} placeholder="0" />
              <CampoSelecao rotulo="Equipe B" className="w-full md:max-w-60" value={simB} onChange={(e) => { setSimB(Number(e.target.value)); setResultado(null) }} opcoes={opcoesEquipe} />
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            <Botao type="submit">Simular Resultado</Botao>
            {resultado && (
              <p role="status" className={`rounded-full px-5 py-2 text-sm font-semibold ${resultado.erro ? 'bg-erro-bg text-erro' : resultado.tom === 'empate' ? 'bg-ouro-claro text-[#7a5d0f]' : 'bg-sucesso-bg text-sucesso'}`}>
                {resultado.erro || resultado.texto}
              </p>
            )}
          </div>
        </form>
      </Card>
    </>
  )
}
