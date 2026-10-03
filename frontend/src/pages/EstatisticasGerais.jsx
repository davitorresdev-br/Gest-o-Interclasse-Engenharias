import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TopBar from '../components/TopBar'
import Tabs from '../components/Tabs'
import Card from '../components/Card'
import KpiCard from '../components/KpiCard'
import Tabela from '../components/Tabela'
import TituloPagina from '../components/TituloPagina'
import { MODALIDADES, nomeModalidade } from '../data/constantes'
import { equipes } from '../data/equipes'
import * as api from '../services/api'

const ABAS = [{ id: 'geral', nome: 'Geral' }, ...MODALIDADES]
const nomeEquipe = (id) => equipes.find((e) => e.id === id)?.nome

export default function EstatisticasGerais() {
  const [aba, setAba] = useState('geral')
  const [dados, setDados] = useState(null)

  useEffect(() => { api.obterEstatisticas().then(setDados) }, [])

  const linhas = dados
    ? (aba === 'geral' ? dados.classificacao : dados.classificacao.filter((c) => c.modalidade === aba))
        .slice()
        .sort((a, b) => b.pts - a.pts || b.v - a.v)
        .slice(0, 5)
        .map((c, i) => ({ ...c, pos: i + 1, id: c.equipeId }))
    : []

  const colunas = [
    { chave: 'pos', titulo: 'Pos', render: (l) => <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${l.pos === 1 ? 'bg-ouro text-marinho' : 'bg-claro text-primario'}`}>{l.pos}</span> },
    { chave: 'equipe', titulo: 'Equipe', render: (l) => <span className="font-semibold">{nomeEquipe(l.equipeId)}</span> },
    { chave: 'modalidade', titulo: 'Modalidade', render: (l) => <span className="text-cinza">{nomeModalidade(l.modalidade)}</span> },
    { chave: 'j', titulo: 'J', alinhar: 'center' },
    { chave: 'v', titulo: 'V', alinhar: 'center' },
    { chave: 'd', titulo: 'D', alinhar: 'center' },
    { chave: 'pts', titulo: 'Pts', alinhar: 'center', render: (l) => <strong className="tabular-nums">{l.pts}</strong> },
  ]

  return (
    <div className="min-h-screen bg-fundo">
      <TopBar title="Interclasse das Engenharias" right={<Link to="/login" className="rounded-lg px-3 py-2 font-medium text-white/85 hover:bg-white/10 hover:text-white">Área do líder</Link>} />
      <main className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">
        <TituloPagina sobretitulo="Edição 2027 · Fase de grupos" titulo="Estatísticas Gerais">
          <Tabs opcoes={ABAS} ativa={aba} onChange={setAba} rotulo="Filtrar por modalidade" />
        </TituloPagina>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {(dados?.kpis ?? []).map((k) => <KpiCard key={k.id} {...k} />)}
          {!dados && Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-[118px] animate-pulse rounded-xl bg-white" />)}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <Card titulo="Classificação geral" acao={<span className="text-xs text-cinza">{aba === 'geral' ? 'Todas as modalidades' : nomeModalidade(aba)}</span>} semPadding>
            <Tabela colunas={colunas} linhas={linhas} />
          </Card>
          <Card titulo="Destaques do campeonato" className="self-start">
            <ol className="space-y-4">
              {(dados?.destaques ?? []).map((d, i) => (
                <li key={d.nome} className="flex items-center gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-ouro to-[#e2c15f] text-sm font-bold text-marinho shadow-[0_2px_6px_rgba(204,161,43,0.4)]">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-marinho">{d.nome}</p>
                    <p className="truncate text-xs text-cinza">{nomeEquipe(d.equipeId)}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-primario">{d.marca}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </main>
    </div>
  )
}
