import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Cabecalho from '../components/Cabecalho'
import Segmentado from '../components/Segmentado'
import Painel from '../components/Painel'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import Icone from '../components/Icone'
import Escudo, { NomeEquipe } from '../components/Escudo'
import FigurinhaMembro from '../components/FigurinhaMembro'
import { Carregando, Falha, Vazio } from '../components/Estado'
import { MODALIDADES, nomeEquipePorSemestre, nomeModalidade } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import { useAuth } from '../context/AuthContext'
import { useAvisos } from '../context/AvisosContext'
import useDados from '../hooks/useDados'
import { lerImagem } from '../lib/imagem'
import * as api from '../services/api'

const VISOES = [{ id: 'elenco', nome: 'Elenco' }, { id: 'desempenho', nome: 'Desempenho' }]
const MSG_DUPLICADO = 'Este membro já está cadastrado em uma equipe desta modalidade' // mesmo texto da API

function CriarEquipe({ modalidade, onCriada }) {
  const { usuario } = useAuth()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const nome = nomeEquipePorSemestre(usuario.turma, usuario.semestre)

  async function criar() {
    setErro('')
    setEnviando(true)
    try {
      await onCriada(await api.criarEquipe(usuario, { modalidade }))
    } catch (err) {
      setErro(err.message)
      setEnviando(false)
    }
  }
  return (
    <div className="cx mx-auto max-w-[520px] px-6 py-7 text-center">
      <span className="inline-block"><Escudo equipe={{ turma: usuario.turma, semestre: usuario.semestre, nome }} grande /></span>
      <h2 className="mt-3 text-[22px] font-bold">Crie sua equipe de {nomeModalidade(modalidade)}</h2>
      <p className="mt-1 text-[15px] text-texto-2">Ela vai se chamar <strong className="text-marinho">{nome}</strong>, pela turma e semestre do seu cadastro. Você entra como líder e depois adiciona os membros.</p>
      {erro && <div className="mt-4"><Aviso tom="erro">{erro}</Aviso></div>}
      <Botao carregando={enviando} onClick={criar} className="mt-5 w-full">{enviando ? 'Criando…' : 'Criar equipe'}</Botao>
    </div>
  )
}

/** Adiciona alguém ao elenco ou, com `membro`, corrige o nome e o RA de quem já está nele. */
function FormMembro({ equipe, numero, membro, onSalvo }) {
  const { usuario } = useAuth()
  const [nome, setNome] = useState(membro?.nome ?? '')
  const [matricula, setMatricula] = useState(membro?.matricula ?? '')
  const [foto, setFoto] = useState(null)
  const [erros, setErros] = useState({})
  const [erroEnvio, setErroEnvio] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [conflito, setConflito] = useState(null)

  // Checagem em tempo real (no servidor): só acusa conflito em OUTRA equipe da MESMA modalidade
  useEffect(() => {
    setConflito(null)
    if (!/^\d{6,12}$/.test(matricula)) return undefined
    let ativo = true
    const t = setTimeout(() => api.encontrarConflitoModalidade(matricula, equipe.id).then((c) => { if (ativo) setConflito(c) }).catch(() => {}), 300)
    return () => { ativo = false; clearTimeout(t) }
  }, [matricula, equipe.id])

  const escolherFoto = (arquivo) => arquivo && lerImagem(arquivo)
    .then((url) => { setFoto(url); setErros((v) => ({ ...v, foto: undefined })) })
    .catch((err) => setErros((v) => ({ ...v, foto: err.message })))

  async function enviar(e) {
    e.preventDefault()
    setErroEnvio('')
    const novos = {}
    if (!nome.trim()) novos.nome = 'Informe o nome completo.'
    if (!matricula) novos.matricula = 'Informe o RA.'
    else if (!/^\d{6,12}$/.test(matricula)) novos.matricula = 'Use apenas números (6 a 12 dígitos).'
    setErros(novos)
    if (Object.keys(novos).length || conflito) return
    setEnviando(true)
    try {
      onSalvo(membro ? await api.corrigirMembro(membro.id, { nome, matricula }) : await api.cadastrarMembro(usuario, { equipeId: equipe.id, nome, matricula, foto }))
    } catch (err) {
      setErroEnvio(err.message)
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-4">
      {!membro && <div className="mx-auto w-[172px]"><FigurinhaMembro nome={nome} matricula={matricula} foto={foto} numero={numero} onFoto={escolherFoto} /></div>}
      {erros.foto && <p role="alert" className="text-center text-[13px] text-erro">{erros.foto}</p>}
      <CampoTexto rotulo="Nome completo" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} placeholder="Ex.: Ana Clara Souza" />
      <CampoTexto rotulo="RA (matrícula)" inputMode="numeric" autoComplete="off" value={matricula} onChange={(e) => setMatricula(e.target.value.replace(/\D/g, ''))} erro={erros.matricula} placeholder="Ex.: 2023104512" dica={membro ? undefined : 'Confira com a pessoa: é pelo RA que o site liga a conta dela à equipe.'} />
      {(conflito || erroEnvio) && <Aviso tom="erro">{conflito ? MSG_DUPLICADO : erroEnvio}</Aviso>}
      {membro
        ? <Botao type="submit" carregando={enviando} disabled={!!conflito || (nome.trim() === membro.nome && matricula === membro.matricula)}>{enviando ? 'Salvando…' : 'Salvar correção'}</Botao>
        : <Botao type="submit" carregando={enviando} disabled={!!conflito}>{enviando ? 'Adicionando…' : 'Adicionar ao elenco'}</Botao>}
    </form>
  )
}

function Elenco({ equipe, adicionando, onFecharPainel, onAdicionar }) {
  const { usuario } = useAuth()
  const { avisar } = useAvisos()
  const { dados: membros, erro, carregando, recarregar, setDados } = useDados(() => api.listarMembros(equipe.id), [equipe.id])
  const [enviando, setEnviando] = useState(null)
  const [corrigindo, setCorrigindo] = useState(null)

  async function trocarFoto(membro, arquivo) {
    if (!arquivo) return
    setEnviando(membro.id)
    try {
      const novo = await api.atualizarFotoMembro(usuario, membro.id, await lerImagem(arquivo))
      setDados((l) => l.map((m) => (m.id === novo.id ? novo : m)))
      avisar(membro.funcao === 'lider' ? 'Foto atualizada em todas as suas equipes' : 'Foto atualizada')
    } catch (err) {
      avisar(err.message)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <>
      {carregando && <Carregando linhas={2} altura={220} />}
      {erro && !membros && <Falha mensagem={erro} onTentar={recarregar} />}
      {membros && (
        <div className="grid grid-cols-2 gap-3.5 min-[560px]:grid-cols-3 min-[1040px]:grid-cols-4">
          {membros.map((m, i) => (
            <div key={m.id}>
              <FigurinhaMembro nome={m.nome} matricula={m.matricula} foto={m.foto} numero={i + 1} lider={m.funcao === 'lider'} enviando={enviando === m.id} onFoto={(a) => trocarFoto(m, a)} />
              {m.funcao !== 'lider' && <button type="button" aria-label={`Corrigir nome ou RA de ${m.nome}`} onClick={() => setCorrigindo(m)} className="min-h-11 w-full text-[15px] text-destaque">Corrigir dados</button>}
            </div>
          ))}
          <button type="button" onClick={onAdicionar} className="grid min-h-[180px] place-content-center justify-items-center gap-2 rounded-[18px] border-2 border-dashed border-destaque/50 font-semibold text-destaque">
            <Icone nome="mais" />Adicionar membro
          </button>
        </div>
      )}
      {membros && <p className="mx-1 mt-4 text-[13px] text-texto-2">Para tirar alguém do elenco, procure o Comitê.</p>}
      <Painel aberto={!!corrigindo} onFechar={() => setCorrigindo(null)} titulo="Corrigir dados" sub={corrigindo?.nome}>
        {corrigindo && <FormMembro key={corrigindo.id} equipe={equipe} membro={corrigindo} onSalvo={(novo) => { setDados((l) => l.map((m) => (m.id === novo.id ? novo : m))); setCorrigindo(null); avisar('Dados corrigidos') }} />}
      </Painel>
      <Painel aberto={adicionando && !!membros} onFechar={onFecharPainel} titulo="Adicionar membro" sub={`${equipe.nome} · ${nomeModalidade(equipe.modalidade)}`}>
        {membros && <FormMembro equipe={equipe} numero={membros.length + 1} onSalvo={(novo) => { setDados((l) => [...l, novo]); onFecharPainel(); avisar(`${novo.nome} entrou no elenco`) }} />}
      </Painel>
    </>
  )
}

const RESULTADO = { vitoria: ['Vitória', 'text-sucesso'], empate: ['Empate', 'text-texto-2'], derrota: ['Derrota', 'text-erro'] }

function Desempenho({ equipe }) {
  const { equipe: buscar } = useEquipes()
  const { dados, erro, carregando, recarregar } = useDados(() => api.obterEstatisticas(equipe.id), [equipe.id])
  if (carregando) return <Carregando linhas={2} altura={180} />
  if (erro) return <Falha mensagem={erro} onTentar={recarregar} />
  if (!dados) return <Vazio titulo="Ainda sem jogos encerrados">O desempenho aparece depois da primeira partida.</Vazio>
  const k = dados.kpis
  const futsal = equipe.modalidade === 'futsal'
  const unidade = futsal ? 'Gols' : 'Sets'
  const linhas = [
    ['Jogos', k.jogos], ['Vitórias', k.vitorias], ...(futsal ? [['Empates', k.empates]] : []), ['Derrotas', k.derrotas],
    [`${unidade} pró`, k.golsPro], [`${unidade} contra`, k.golsContra],
    // Os cartões são lançados por partida, somando os dois times
    ...(futsal ? [['Cartões nos jogos da equipe', `${k.amarelos} ${k.amarelos === 1 ? 'amarelo' : 'amarelos'}, ${k.vermelhos} ${k.vermelhos === 1 ? 'vermelho' : 'vermelhos'}`]] : []),
  ]
  return (
    <div className="colunas">
      <section className="mb-7">
        <h2 className="secao">Resumo</h2>
        <dl className="lista">{linhas.map(([r, v]) => <div key={r} className="linha"><dt>{r}</dt><dd className="ml-auto text-right font-semibold tabular-nums">{v}</dd></div>)}</dl>
      </section>
      <section>
        <h2 className="secao">Partidas</h2>
        <ul className="lista">
          {dados.historico.map((h) => {
            const [texto, cor] = RESULTADO[h.resultado]
            return (
              <li key={h.partidaId} className="relative">
                <div className="linha">
                  <Escudo equipe={buscar(h.adversarioId)} />
                  <NomeEquipe equipe={buscar(h.adversarioId)} extra={`${h.rodada}ª rodada`} />
                  <span className="ml-auto shrink-0 text-right"><strong className="block text-[20px] font-semibold leading-tight tabular-nums">{h.placar}</strong><span className={`text-[13px] font-semibold ${cor}`}>{texto}</span></span>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

export default function MinhaEquipe() {
  const { usuario } = useAuth()
  const { avisar } = useAvisos()
  const { equipes, carregando, erro, recarregar } = useEquipes()
  const [params, setParams] = useSearchParams()
  const [modalidade, setModalidade] = useState(null)
  const [adicionando, setAdicionando] = useState(false)
  const minhas = equipes.filter((e) => e.liderId === usuario.id)
  const atual = modalidade ?? minhas[0]?.modalidade ?? MODALIDADES[0].id
  const equipe = minhas.find((e) => e.modalidade === atual)
  const visao = params.get('ver') === 'desempenho' ? 'desempenho' : 'elenco'

  return (
    <>
      <Cabecalho
        titulo="Minha equipe"
        sub={equipe?.nome}
        acao={equipe && visao === 'elenco' && <button type="button" className="bt-redondo" aria-label="Adicionar membro" onClick={() => setAdicionando(true)}><Icone nome="mais" /></button>}
      />
      <Segmentado opcoes={MODALIDADES} valor={atual} onChange={setModalidade} rotulo="Modalidade" className="lateral:max-w-[340px]" />
      {equipe && <Segmentado opcoes={VISOES} valor={visao} onChange={(v) => setParams(v === 'elenco' ? {} : { ver: v }, { replace: true })} rotulo="O que ver" className="mt-3 lateral:max-w-[340px]" />}
      <div className="mt-5">
        {carregando ? <Carregando altura={220} />
          : erro && !equipes.length ? <Falha mensagem={erro} onTentar={recarregar} />
            : !equipe ? <CriarEquipe key={atual} modalidade={atual} onCriada={async (nova) => { await recarregar(); setModalidade(nova.modalidade); avisar('Equipe criada. Agora adicione os membros.') }} />
              : visao === 'elenco' ? <Elenco key={equipe.id} equipe={equipe} adicionando={adicionando} onAdicionar={() => setAdicionando(true)} onFecharPainel={() => setAdicionando(false)} />
                : <Desempenho equipe={equipe} />}
      </div>
    </>
  )
}
