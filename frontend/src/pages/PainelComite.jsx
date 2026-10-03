import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar'
import Tabs from '../components/Tabs'
import Card from '../components/Card'
import Tabela from '../components/Tabela'
import Selo from '../components/Selo'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import Avatar from '../components/Avatar'
import CampoSelecao from '../components/CampoSelecao'
import TituloPagina from '../components/TituloPagina'
import { MODALIDADES, TURMAS, PERFIS, STATUS_PARTIDA, nomeModalidade } from '../data/constantes'
import { equipes } from '../data/equipes'
import { useAuth } from '../context/AuthContext'
import * as api from '../services/api'

const ABAS = [{ id: 'grupos', nome: 'Grupos e Membros' }, { id: 'resultado', nome: 'Lançar Resultado' }]
const nomeEquipe = (id) => equipes.find((e) => e.id === id)?.nome
const seloStatus = (s) =>
  s === STATUS_PARTIDA.AO_VIVO ? <Selo tom="vermelho" ponto>Ao vivo</Selo> : s === STATUS_PARTIDA.ENCERRADA ? <Selo tom="cinza">Encerrada</Selo> : <Selo tom="azul">Agendada</Selo>

function GruposMembros() {
  const [grupos, setGrupos] = useState([])
  const [modalidade, setModalidade] = useState('')
  const [turma, setTurma] = useState('')
  const [selecionada, setSelecionada] = useState(null)

  useEffect(() => { api.listarGrupos().then(setGrupos) }, [])

  const filtrados = grupos.filter((g) => (!modalidade || g.modalidade === modalidade) && (!turma || g.turma === turma))
  const equipeSel = grupos.find((g) => g.id === selecionada)

  return (
    <div className="space-y-8">
      <Card titulo="Grupos cadastrados" semPadding acao={
        <div className="flex flex-wrap gap-3">
          <CampoSelecao rotulo="Modalidade" className="w-40" value={modalidade} onChange={(e) => setModalidade(e.target.value)} opcoes={[{ valor: '', rotulo: 'Todas' }, ...MODALIDADES.map((m) => ({ valor: m.id, rotulo: m.nome }))]} />
          <CampoSelecao rotulo="Turma" className="w-64" value={turma} onChange={(e) => setTurma(e.target.value)} opcoes={[{ valor: '', rotulo: 'Todas as turmas' }, ...TURMAS.map((t) => ({ valor: t, rotulo: t }))]} />
        </div>
      }>
        <Tabela
          linhas={filtrados}
          onLinhaClick={(l) => setSelecionada(l.id)}
          linhaSelecionada={selecionada}
          colunas={[
            { chave: 'nome', titulo: 'Equipe', render: (l) => <span className="font-semibold">{l.nome}</span> },
            { chave: 'modalidade', titulo: 'Modalidade', render: (l) => nomeModalidade(l.modalidade) },
            { chave: 'turma', titulo: 'Turma', render: (l) => <span className="text-cinza">{l.turma}</span> },
            { chave: 'semestre', titulo: 'Semestre', alinhar: 'center', render: (l) => `${l.semestre}º` },
            { chave: 'liderNome', titulo: 'Líder' },
            { chave: 'liderEmail', titulo: 'E-mail', render: (l) => <span className="text-destaque">{l.liderEmail}</span> },
            { chave: 'membros', titulo: 'Membros', alinhar: 'center', render: (l) => <Selo tom="azul">{l.membros.length}</Selo> },
          ]}
        />
      </Card>

      <Card titulo={equipeSel ? `Membros — ${equipeSel.nome}` : 'Membros'} semPadding>
        {equipeSel ? (
          <Tabela
            linhas={equipeSel.membros}
            colunas={[
              { chave: 'nome', titulo: 'Nome', render: (l) => <span className="flex items-center gap-3"><Avatar nome={l.nome} foto={l.foto} /><span className="font-medium">{l.nome}</span></span> },
              { chave: 'matricula', titulo: 'Matrícula', render: (l) => <span className="tabular-nums">{l.matricula}</span> },
              { chave: 'email', titulo: 'E-mail', render: (l) => <span className="text-cinza">{l.email || '—'}</span> },
              { chave: 'funcao', titulo: 'Função', render: (l) => (l.funcao === 'lider' ? <Selo tom="azul">Líder</Selo> : <span className="text-cinza">Membro</span>) },
            ]}
          />
        ) : (
          <p className="px-6 py-10 text-center text-sm text-cinza">Selecione uma equipe na tabela acima para ver os membros.</p>
        )}
      </Card>
    </div>
  )
}

function LancarResultado({ usuario }) {
  const [partidas, setPartidas] = useState([])
  const [partidaId, setPartidaId] = useState('')
  const [placar, setPlacar] = useState({ a: '', b: '' })
  const [enviando, setEnviando] = useState(null)
  const [msg, setMsg] = useState(null)

  useEffect(() => { api.listarPartidas().then((l) => { setPartidas(l); setPartidaId(l[0]?.id ?? '') }) }, [])

  const partida = useMemo(() => partidas.find((p) => p.id === partidaId), [partidas, partidaId])
  useEffect(() => { if (partida) setPlacar({ a: partida.placarA ?? '', b: partida.placarB ?? '' }); setMsg(null) }, [partidaId])

  async function salvar(status) {
    if (placar.a === '' || placar.b === '') return setMsg({ tom: 'erro', texto: 'Informe o placar das duas equipes.' })
    setEnviando(status)
    try {
      const atualizada = await api.salvarResultado(usuario, partidaId, { placarA: Number(placar.a), placarB: Number(placar.b), status })
      setPartidas((l) => l.map((p) => (p.id === atualizada.id ? atualizada : p)))
      setMsg({ tom: 'sucesso', texto: status === STATUS_PARTIDA.AO_VIVO ? 'Partida marcada como ao vivo. Placar atualizado.' : 'Resultado salvo e partida encerrada.' })
    } catch (err) {
      setMsg({ tom: 'erro', texto: err.message })
    } finally {
      setEnviando(null)
    }
  }

  const input = 'h-24 w-full rounded-xl border border-borda bg-fundo text-center text-5xl font-bold tabular-nums text-marinho outline-none transition focus:border-destaque focus:bg-white focus:ring-4 focus:ring-destaque/15'

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <Card titulo="Lançar resultado da partida">
        <div className="space-y-6">
          <CampoSelecao
            rotulo="Partida"
            value={partidaId}
            onChange={(e) => setPartidaId(e.target.value)}
            opcoes={partidas.map((p) => ({ valor: p.id, rotulo: `${nomeModalidade(p.modalidade)} · ${p.rodada}ª rodada — ${nomeEquipe(p.timeA)} x ${nomeEquipe(p.timeB)} (${p.status})` }))}
          />
          {partida && (
            <>
              <div className="flex items-center justify-between text-sm text-cinza">
                <span>{new Date(partida.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</span>
                {seloStatus(partida.status)}
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-4">
                <div>
                  <label htmlFor="placar-time-a" className="mb-2 block text-center text-sm font-semibold">{nomeEquipe(partida.timeA)}<span className="block text-xs font-normal text-cinza">Time A</span></label>
                  <input id="placar-time-a" type="number" min="0" value={placar.a} onChange={(e) => setPlacar({ ...placar, a: e.target.value })} className={input} placeholder="0" />
                </div>
                <span className="pb-9 text-lg font-black tracking-widest text-destaque">×</span>
                <div>
                  <label htmlFor="placar-time-b" className="mb-2 block text-center text-sm font-semibold">{nomeEquipe(partida.timeB)}<span className="block text-xs font-normal text-cinza">Time B</span></label>
                  <input id="placar-time-b" type="number" min="0" value={placar.b} onChange={(e) => setPlacar({ ...placar, b: e.target.value })} className={input} placeholder="0" />
                </div>
              </div>
              {msg && <Aviso tom={msg.tom}>{msg.texto}</Aviso>}
              <div className="flex flex-wrap justify-end gap-3">
                <Botao variante="secundario" carregando={enviando === STATUS_PARTIDA.AO_VIVO} disabled={!!enviando} onClick={() => salvar(STATUS_PARTIDA.AO_VIVO)}>Marcar como Ao Vivo</Botao>
                <Botao carregando={enviando === STATUS_PARTIDA.ENCERRADA} disabled={!!enviando} onClick={() => salvar(STATUS_PARTIDA.ENCERRADA)}>Salvar Resultado</Botao>
              </div>
            </>
          )}
        </div>
      </Card>
      <div className="space-y-6 self-start">
        <Aviso tom="ouro">
          Permissão restrita: somente membros do Comitê podem lançar ou editar placares. Líderes e atletas têm acesso apenas de leitura. Toda alteração é revalidada no servidor.
        </Aviso>
        <Card titulo="Partidas de hoje e próximas" semPadding>
          <ul className="divide-y divide-borda">
            {partidas.filter((p) => p.status !== STATUS_PARTIDA.ENCERRADA).map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setPartidaId(p.id)} className={`flex w-full items-center justify-between gap-3 px-6 py-3.5 text-left text-sm transition hover:bg-claro/50 ${p.id === partidaId ? 'bg-claro/70' : ''}`}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{nomeEquipe(p.timeA)} x {nomeEquipe(p.timeB)}</span>
                    <span className="text-xs text-cinza">{nomeModalidade(p.modalidade)} · {p.rodada}ª rodada</span>
                  </span>
                  {seloStatus(p.status)}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

export default function PainelComite() {
  const { usuario, sair } = useAuth()
  const navigate = useNavigate()
  const [aba, setAba] = useState('grupos')
  const ehComite = usuario?.perfil === PERFIS.COMITE

  return (
    <div className="min-h-screen bg-fundo">
      <TopBar
        title="Interclasse das Engenharias — Painel do Comitê"
        badge={<Selo tom="ouro" className="tracking-widest">COMITÊ</Selo>}
        right={
          <>
            <span className="hidden sm:inline">{usuario.nome}</span>
            <Botao variante="fantasma" className="h-9 px-3" onClick={() => { sair(); navigate('/login') }}>Sair</Botao>
          </>
        }
      />
      <main className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">
        <TituloPagina sobretitulo="Administração" titulo={aba === 'grupos' ? 'Grupos e Membros' : 'Lançar Resultado'}>
          <Tabs opcoes={ABAS} ativa={aba} onChange={setAba} rotulo="Seções do painel" />
        </TituloPagina>
        {aba === 'grupos' && <GruposMembros />}
        {/* Dupla checagem: além da guarda de rota, o formulário só é montado para o perfil Comitê */}
        {aba === 'resultado' && (ehComite ? <LancarResultado usuario={usuario} /> : <Aviso tom="erro">Acesso negado.</Aviso>)}
      </main>
    </div>
  )
}
