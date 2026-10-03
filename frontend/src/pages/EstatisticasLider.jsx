import { useEffect, useState } from 'react'
import Card from '../components/Card'
import KpiCard from '../components/KpiCard'
import Tabela from '../components/Tabela'
import Selo from '../components/Selo'
import TituloPagina from '../components/TituloPagina'
import Avatar from '../components/Avatar'
import { nomeModalidade } from '../data/constantes'
import { equipes } from '../data/equipes'
import { useAuth } from '../context/AuthContext'
import * as api from '../services/api'

const nomeEquipe = (id) => equipes.find((e) => e.id === id)?.nome

export default function EstatisticasLider() {
  const { usuario } = useAuth()
  // Exibe apenas a equipe principal que o líder gerencia (a primeira com estatísticas)
  const equipe = equipes.find((e) => e.liderId === usuario.id)
  const [dados, setDados] = useState(undefined)

  useEffect(() => { if (equipe) api.obterEstatisticas(equipe.id).then(setDados) }, [equipe?.id])

  if (!equipe) return <Card><p className="text-cinza">Nenhuma equipe vinculada ao seu usuário.</p></Card>

  const k = dados?.kpis
  return (
    <>
      <TituloPagina sobretitulo={`${nomeModalidade(equipe.modalidade)} · ${equipe.turma}`} titulo={`Estatísticas — ${equipe.nome}`}>
        <Selo tom="azul">● Visível só para líderes</Selo>
      </TituloPagina>

      {dados === null && <Card><p className="text-cinza">Ainda não há estatísticas para esta equipe.</p></Card>}
      {dados === undefined && <div className="h-40 animate-pulse rounded-2xl bg-white" />}

      {dados && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            <KpiCard rotulo="Jogos" valor={k.jogos} />
            <KpiCard rotulo="Vitórias" valor={k.vitorias} tom="sucesso" />
            <KpiCard rotulo="Derrotas" valor={k.derrotas} tom="erro" />
            <KpiCard rotulo="Gols pró" valor={k.golsPro} />
            <KpiCard rotulo="Gols contra" valor={k.golsContra} />
            <div className="relative overflow-hidden rounded-xl bg-white p-5 shadow-card">
              <span className="absolute inset-y-0 left-0 w-1 bg-destaque/70" />
              <p className="text-xs font-medium uppercase tracking-wider text-cinza">Cartões</p>
              <div className="mt-2 flex items-center gap-4 text-3xl font-bold tabular-nums">
                <span className="flex items-center gap-1.5"><span className="h-6 w-4 rounded-sm bg-[#f2c230]" aria-label="Amarelos" />{k.amarelos}</span>
                <span className="flex items-center gap-1.5"><span className="h-6 w-4 rounded-sm bg-erro" aria-label="Vermelhos" />{k.vermelhos}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-8 xl:grid-cols-2">
            <Card titulo="Histórico de partidas" semPadding>
              <Tabela
                chaveLinha="rodada"
                linhas={dados.historico}
                colunas={[
                  { chave: 'rodada', titulo: 'Rodada', render: (l) => `${l.rodada}ª` },
                  { chave: 'adv', titulo: 'Adversário', render: (l) => <span className="font-semibold">{nomeEquipe(l.adversarioId)}</span> },
                  { chave: 'placar', titulo: 'Placar', alinhar: 'center', render: (l) => <span className="font-semibold tabular-nums">{l.placar}</span> },
                  { chave: 'res', titulo: 'Resultado', alinhar: 'right', render: (l) => (l.resultado === 'vitoria' ? <Selo tom="verde">Vitória</Selo> : <Selo tom="vermelho">Derrota</Selo>) },
                ]}
              />
            </Card>
            <Card titulo="Desempenho por jogador" semPadding>
              <Tabela
                chaveLinha="nome"
                linhas={dados.jogadores}
                colunas={[
                  { chave: 'nome', titulo: 'Jogador', render: (l) => <span className="flex items-center gap-3"><Avatar nome={l.nome} tamanho={30} /><span className="font-medium">{l.nome}</span></span> },
                  { chave: 'j', titulo: 'J', alinhar: 'center' },
                  { chave: 'gols', titulo: 'Gols', alinhar: 'center' },
                  { chave: 'ca', titulo: 'CA', alinhar: 'center' },
                  { chave: 'cv', titulo: 'CV', alinhar: 'center' },
                  {
                    chave: 'ap', titulo: 'Aproveitamento', alinhar: 'right',
                    render: (l) => (
                      <span className="inline-flex items-center gap-2">
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-claro"><span className="block h-full rounded-full bg-primario" style={{ width: `${l.aproveitamento}%` }} /></span>
                        <span className="w-9 text-right tabular-nums">{l.aproveitamento}%</span>
                      </span>
                    ),
                  },
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </>
  )
}
