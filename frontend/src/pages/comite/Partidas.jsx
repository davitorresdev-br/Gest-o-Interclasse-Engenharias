import { useLayoutEffect, useRef, useState } from 'react'
import Cabecalho from '../../components/Cabecalho'
import Segmentado from '../../components/Segmentado'
import Painel from '../../components/Painel'
import Passo from '../../components/Passo'
import Botao from '../../components/Botao'
import Aviso from '../../components/Aviso'
import Icone from '../../components/Icone'
import CampoTexto from '../../components/CampoTexto'
import CampoSelecao from '../../components/CampoSelecao'
import Escudo from '../../components/Escudo'
import { JogosPorDia } from '../../components/LinhaJogo'
import { Carregando, Falha, Vazio } from '../../components/Estado'
import { MODALIDADES, STATUS_PARTIDA, nomeModalidade } from '../../data/constantes'
import { useEquipes } from '../../context/EquipesContext'
import { useAuth } from '../../context/AuthContext'
import { useAvisos } from '../../context/AvisosContext'
import useDados from '../../hooks/useDados'
import useAoVivo from '../../hooks/useAoVivo'
import { abrir, espera, recolher } from '../../lib/anima'
import { agendaDoJogo, dataLonga, maisCedo, maisRecente, nomeCurto, partesDaEquipe } from '../../lib/equipe'
import * as api from '../../services/api'

const { AGENDADA, AO_VIVO, ENCERRADA } = STATUS_PARTIDA
const LISTAS = [{ id: 'lancar', nome: 'A lançar' }, { id: 'fim', nome: 'Encerradas' }]

/** Próximo sábado fora de novembro, para a data já vir válida */
function proximoSabado() {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  do d.setDate(d.getDate() + 1); while (d.getDay() !== 6 || d.getMonth() === 10)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Agendar({ onCriada }) {
  const { usuario } = useAuth()
  const { equipes } = useEquipes()
  const [form, setForm] = useState({ modalidade: MODALIDADES[0].id, rodada: '1', data: proximoSabado(), hora: '', local: '', timeA: '', timeB: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const opcoes = (outra) => [{ valor: '', rotulo: 'Selecione' }, ...equipes.filter((e) => e.modalidade === form.modalidade && e.id !== outra).map((e) => ({ valor: e.id, rotulo: nomeCurto(e) }))]
  const set = (chave) => (e) => setForm((f) => ({ ...f, [chave]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    if (!form.timeA || !form.timeB || !form.data) return setErro('Preencha equipes e data.')
    // Regulamento: jogos apenas aos sábados e nunca em novembro (o servidor confere de novo)
    const dia = new Date(`${form.data}T12:00`)
    if (dia.getDay() !== 6) return setErro('As partidas acontecem apenas aos sábados.')
    if (dia.getMonth() === 10) return setErro('Não há jogos em novembro (Semana das Engenharias).')
    setEnviando(true)
    try {
      onCriada(await api.criarPartida(usuario, form))
    } catch (err) {
      setErro(err.message)
      setEnviando(false)
    }
  }
  return (
    <form onSubmit={enviar} noValidate className="grid grid-cols-2 gap-4">
      <Segmentado className="col-span-2" opcoes={MODALIDADES} valor={form.modalidade} onChange={(m) => setForm((f) => ({ ...f, modalidade: m, timeA: '', timeB: '' }))} rotulo="Modalidade" />
      <CampoSelecao rotulo="Equipe A" value={form.timeA} onChange={set('timeA')} opcoes={opcoes(form.timeB)} />
      <CampoSelecao rotulo="Equipe B" value={form.timeB} onChange={set('timeB')} opcoes={opcoes(form.timeA)} />
      <CampoTexto rotulo="Data (sábado)" type="date" value={form.data} onChange={set('data')} />
      <CampoTexto rotulo="Horário" type="time" value={form.hora} onChange={set('hora')} />
      <CampoTexto rotulo="Local" maxLength={60} placeholder="Ex.: Quadra 1" value={form.local} onChange={set('local')} />
      <CampoTexto rotulo="Rodada" type="number" inputMode="numeric" min="1" max="99" value={form.rodada} onChange={set('rodada')} />
      <p className="col-span-2 -mt-1 ml-1 text-[13px] text-texto-2">Sem horário ou local, o site mostra “a definir”. Dá para preencher depois, tocando na partida.</p>
      {erro && <div className="col-span-2"><Aviso tom="erro">{erro}</Aviso></div>}
      <Botao type="submit" carregando={enviando} className="col-span-2">{enviando ? 'Agendando…' : 'Agendar partida'}</Botao>
    </form>
  )
}

/** Horário e local têm botão próprio: mudar a agenda não mexe no placar que está sendo digitado. */
function Agenda({ partida: p, onSalvar }) {
  const [form, setForm] = useState(null) // null: só mostra
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (chave) => (e) => setForm((f) => ({ ...f, [chave]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await onSalvar(form)
      setForm(null)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }
  if (!form) {
    return (
      <div className="lista">
        <button type="button" className="linha" onClick={() => setForm({ hora: p.hora, local: p.local })}>
          <Icone nome="relogio" className="text-destaque" />
          <span className="min-w-0 break-words">{agendaDoJogo(p)}</span>
          <span className="ml-auto shrink-0 text-destaque">Editar</span>
        </button>
      </div>
    )
  }
  return (
    <form onSubmit={enviar} noValidate className="grid grid-cols-2 gap-4">
      <CampoTexto rotulo="Horário" type="time" value={form.hora} onChange={set('hora')} />
      <CampoTexto rotulo="Local" maxLength={60} placeholder="Ex.: Quadra 1" value={form.local} onChange={set('local')} />
      {erro && <div className="col-span-2"><Aviso tom="erro">{erro}</Aviso></div>}
      <Botao variante="cinza" disabled={enviando} onClick={() => { setForm(null); setErro('') }}>Cancelar</Botao>
      <Botao type="submit" variante="secundario" carregando={enviando}>Salvar</Botao>
    </form>
  )
}

/** Guarda a própria cópia do placar: atualizações vindas de outra pessoa não apagam o que está sendo digitado. */
function Lancar({ partida: p, onSalvar, onAgenda, onExcluir }) {
  const { equipe } = useEquipes()
  const [v, setV] = useState({ a: p.placarA ?? 0, b: p.placarB ?? 0, amarelos: p.cartoes.amarelos, vermelhos: p.cartoes.vermelhos })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(null)
  const muda = (k) => (n) => { setErro(''); setV((x) => ({ ...x, [k]: n })) }
  const volei = p.modalidade === 'volei'

  async function salvar(status) {
    if (volei && status === ENCERRADA && v.a === v.b) return setErro('No vôlei não há empate: ajuste os sets vencidos.')
    setErro('')
    setEnviando(status)
    try {
      await onSalvar({ placarA: v.a, placarB: v.b, status, cartoes: { amarelos: v.amarelos, vermelhos: v.vermelhos } })
    } catch (err) {
      setErro(err.message)
      setEnviando(null)
    }
  }
  const lado = (id, k) => {
    const { curso, semestre } = partesDaEquipe(equipe(id))
    return (
      <div className="cx flex min-w-0 flex-col items-center px-2 pb-3 pt-3.5 text-center">
        <Escudo equipe={equipe(id)} />
        <span className="mt-1.5 text-[15px] font-semibold leading-tight">{curso}</span>
        {semestre && <span className="text-[13px] text-texto-2">{semestre}º semestre</span>}
        <output className="text-[64px] font-bold leading-[1.12] tracking-tight tabular-nums">{v[k]}</output>
        <Passo grande valor={v[k]} onChange={muda(k)} rotulo={`placar de ${nomeCurto(equipe(id))}`} />
      </div>
    )
  }
  const cartao = (k, rotulo, cor) => (
    <div className="linha !pr-2.5"><span className="mx-1.5 h-[21px] w-[15px] rounded-[3px]" style={{ background: cor }} />{rotulo}<span className="ml-auto font-semibold tabular-nums">{v[k]}</span><Passo valor={v[k]} onChange={muda(k)} rotulo={rotulo.toLowerCase()} /></div>
  )
  const botao = (variante, status, texto) => <Botao variante={variante} carregando={enviando === status} disabled={!!enviando} onClick={() => salvar(status)}>{texto}</Botao>
  return (
    <div className="grid gap-4">
      {p.status !== ENCERRADA && <Agenda partida={p} onSalvar={onAgenda} />}
      <div className="grid grid-cols-2 gap-2.5">{lado(p.timeA, 'a')}{lado(p.timeB, 'b')}</div>
      {volei ? <p className="text-center text-[13px] text-texto-2">No vôlei, o placar é o número de sets vencidos.</p>
        : <div className="lista">{cartao('amarelos', 'Cartões amarelos', '#f2c230')}{cartao('vermelhos', 'Cartões vermelhos', 'var(--color-erro)')}</div>}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <div className="grid gap-2.5">
        {p.status === AGENDADA && <>{botao('primario', AO_VIVO, 'Começar partida')}{botao('secundario', ENCERRADA, 'Lançar placar final')}</>}
        {p.status === AO_VIVO && <>{botao('primario', AO_VIVO, 'Atualizar placar')}{botao('secundario', ENCERRADA, 'Encerrar partida')}</>}
        {p.status === ENCERRADA && botao('primario', ENCERRADA, 'Salvar correção')}
        <Botao variante="perigo" disabled={!!enviando} onClick={onExcluir}>Excluir partida</Botao>
      </div>
    </div>
  )
}

const linhasDaPartida = (id) => {
  const l = document.querySelector(`[data-jogo="${id}"]`)
  if (!l) return []
  const lista = l.parentElement
  return lista.children.length > 1 ? [l] : [lista.previousElementSibling, lista]
}

export default function Partidas() {
  const { usuario } = useAuth()
  const { equipe } = useEquipes()
  const { avisar, confirmar } = useAvisos()
  const { dados: partidas, erro, carregando, recarregar, setDados } = useDados(() => api.listarPartidas())
  const [lista, setLista] = useState('lancar')
  const [editando, setEditando] = useState(null)
  const [agendando, setAgendando] = useState(false)

  // Enquanto uma linha se recolhe, o aviso de tempo real espera, para não redesenhar no meio
  const ocupado = useRef(false)
  const pendente = useRef(false)
  useAoVivo(() => { if (ocupado.current) pendente.current = true; else recarregar({ silencioso: true }) })

  const [entrou, setEntrou] = useState(null) // partida que acabou de aparecer em outro lugar: abre a linha
  useLayoutEffect(() => { if (entrou) linhasDaPartida(entrou.id).forEach(abrir) }, [entrou])

  /** Troca (nova), põe de volta (nova) ou tira (null) uma partida da lista, com a linha se recolhendo quando ela muda de lugar */
  async function aplicar(id, nova, mudouDeLugar) {
    ocupado.current = true
    if (mudouDeLugar) {
      await espera(240)
      await Promise.all(linhasDaPartida(id).map(recolher))
    }
    setDados((l) => [...(l ?? []).filter((p) => p.id !== id), ...(nova ? [nova] : [])])
    if (mudouDeLugar && nova) setEntrou({ id })
    ocupado.current = false
    if (pendente.current) { pendente.current = false; recarregar({ silencioso: true }) }
  }

  const desfazer = (fn) => ({ rotulo: 'Desfazer', aoTocar: () => fn().catch((err) => { avisar(err.message); recarregar({ silencioso: true }) }) })

  async function salvar(dados) {
    const antes = editando
    const nova = await api.salvarResultado(usuario, antes.id, dados)
    const mudou = antes.status !== nova.status
    setEditando(null)
    avisar(nova.status === AO_VIVO ? (mudou ? 'Partida começou' : 'Placar atualizado') : mudou ? 'Partida encerrada' : 'Correção salva', desfazer(async () => {
      const { placarA, placarB, status, cartoes } = antes
      await aplicar(antes.id, await api.salvarResultado(usuario, antes.id, { placarA, placarB, status, cartoes }), mudou)
    }))
    await aplicar(antes.id, nova, mudou)
  }

  async function salvarAgenda(dados) {
    const nova = await api.mudarAgenda(editando.id, dados)
    setDados((l) => l.map((p) => (p.id === nova.id ? nova : p)))
    setEditando(nova) // o painel continua aberto, com o placar que estava sendo digitado
    avisar('Horário e local salvos')
  }

  async function excluir() {
    const p = editando
    const jogo = `${nomeCurto(equipe(p.timeA))} x ${nomeCurto(equipe(p.timeB))}`
    if (!await confirmar({ titulo: 'Excluir esta partida?', texto: p.status === ENCERRADA ? `${jogo}. O placar sai dos resultados e da classificação.` : `${jogo}. Ela sai da lista de jogos.`, acao: 'Excluir partida' })) return
    try {
      await api.excluirPartida(usuario, p.id)
    } catch (err) {
      return avisar(err.message)
    }
    setEditando(null)
    avisar('Partida excluída', desfazer(async () => aplicar(p.id, await api.restaurarPartida(p.id), true)))
    await aplicar(p.id, null, true)
  }

  const com = (s) => (partidas ?? []).filter((p) => p.status === s)
  const aoVivo = maisCedo(com(AO_VIVO))
  const agendadas = maisCedo(com(AGENDADA))
  const encerradas = maisRecente(com(ENCERRADA))

  return (
    <>
      <Cabecalho titulo="Partidas" sub="Toque numa partida para lançar o placar" acao={<button type="button" className="bt-redondo" aria-label="Agendar partida" onClick={() => setAgendando(true)}><Icone nome="mais" /></button>} />
      <Segmentado opcoes={LISTAS} valor={lista} onChange={setLista} rotulo="Quais partidas" className="mb-5 lateral:max-w-[340px]" />
      {carregando && <Carregando linhas={3} />}
      {erro && !partidas && <Falha mensagem={erro} onTentar={recarregar} />}
      {partidas && (lista === 'fim'
        ? (encerradas.length ? <JogosPorDia partidas={encerradas} onAbrir={setEditando} /> : <Vazio titulo="Nenhuma partida encerrada">Encerre uma partida para vê-la aqui.</Vazio>)
        : (
          <div className="colunas">
            <section className="mb-7">
              <h2 className="secao">Em andamento</h2>
              {aoVivo.length ? <JogosPorDia partidas={aoVivo} onAbrir={setEditando} /> : <Vazio titulo="Nenhum jogo ao vivo">Toque numa partida agendada para começar.</Vazio>}
            </section>
            <section>
              <h2 className="secao">Agendadas</h2>
              {agendadas.length ? <JogosPorDia partidas={agendadas} onAbrir={setEditando} /> : <Vazio titulo="Nenhuma partida agendada">Use o botão + para agendar.</Vazio>}
            </section>
          </div>
        ))}

      <Painel
        aberto={!!editando}
        onFechar={() => setEditando(null)}
        titulo={editando?.status === ENCERRADA ? 'Corrigir resultado' : 'Lançar resultado'}
        sub={editando && `${nomeModalidade(editando.modalidade)} · ${editando.rodada}ª rodada · ${dataLonga(editando.data)}`}
      >
        {editando && <Lancar key={editando.id} partida={editando} onSalvar={salvar} onAgenda={salvarAgenda} onExcluir={excluir} />}
      </Painel>
      <Painel aberto={agendando} onFechar={() => setAgendando(false)} titulo="Agendar partida" sub="Jogos só aos sábados, menos em novembro">
        <Agendar onCriada={(nova) => { setAgendando(false); setLista('lancar'); avisar('Partida agendada'); setDados((l) => [...(l ?? []).filter((p) => p.id !== nova.id), nova]) }} />
      </Painel>
    </>
  )
}
