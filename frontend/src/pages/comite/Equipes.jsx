import { useState } from 'react'
import Cabecalho from '../../components/Cabecalho'
import Segmentado from '../../components/Segmentado'
import CampoSelecao from '../../components/CampoSelecao'
import Painel from '../../components/Painel'
import Botao from '../../components/Botao'
import Aviso from '../../components/Aviso'
import Avatar from '../../components/Avatar'
import Icone from '../../components/Icone'
import Escudo, { NomeEquipe } from '../../components/Escudo'
import { Carregando, Falha, Vazio } from '../../components/Estado'
import { MODALIDADES, TURMAS, nomeModalidade } from '../../data/constantes'
import { useEquipes } from '../../context/EquipesContext'
import { useAuth } from '../../context/AuthContext'
import { useAvisos } from '../../context/AvisosContext'
import useDados from '../../hooks/useDados'
import { nomeCurto } from '../../lib/equipe'
import * as api from '../../services/api'

const FILTROS = [{ id: '', nome: 'Todas' }, ...MODALIDADES]
const contar = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`

export default function Equipes() {
  const { usuario } = useAuth()
  const { recarregar: recarregarEquipes } = useEquipes()
  const { avisar, confirmar, escolher } = useAvisos()
  const { dados: grupos, erro, carregando, recarregar, setDados } = useDados(() => api.listarGrupos())
  const [modalidade, setModalidade] = useState('')
  const [turma, setTurma] = useState('')
  const [aberta, setAberta] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState('') // recusas do servidor explicam o que fazer: ficam no painel, não num aviso que some
  const sel = grupos?.find((g) => g.id === aberta)
  const filtrados = (grupos ?? []).filter((g) => (!modalidade || g.modalidade === modalidade) && (!turma || g.turma === turma))

  async function executar(chamada, sucesso) {
    setOcupado(true)
    setFalha('')
    try {
      await chamada()
      setDados(await api.listarGrupos())
      recarregarEquipes().catch(() => {})
      avisar(sucesso)
      return true
    } catch (err) {
      setFalha(err.message)
      return false
    } finally {
      setOcupado(false)
    }
  }

  // Usado quando alguém tranca o curso ou desiste. As contas das pessoas continuam existindo.
  async function acoesDoMembro(m) {
    if (m.funcao === 'lider') return avisar('Para trocar o líder, toque em outra pessoa do elenco')
    const lider = sel.membros.find((x) => x.funcao === 'lider')
    const acao = await escolher({
      titulo: m.nome,
      texto: m.temConta ? `Se virar líder, ${lider?.nome ?? 'quem lidera hoje'} continua no elenco como membro. Se for removida, a pessoa mantém a conta.` : 'Sem conta no site, então ainda não pode ser líder. Ao remover, a pessoa sai só do elenco.',
      opcoes: [...(m.temConta ? [{ id: 'lider', rotulo: 'Tornar líder' }] : []), { id: 'remover', rotulo: 'Remover da equipe', perigo: true }],
    })
    if (acao === 'lider') await executar(() => api.promoverLider(usuario, sel.id, m.id), `${m.nome} agora lidera a equipe`)
    if (acao === 'remover') await executar(() => api.removerMembro(usuario, sel.id, m.id), `${m.nome} saiu da equipe`)
  }

  async function excluirEquipe() {
    const ok = await confirmar({
      titulo: `Excluir ${sel.nome}?`,
      texto: `${contar(sel.membros.length)} saem do elenco de ${nomeModalidade(sel.modalidade)}, e as partidas agendadas da equipe também são excluídas. As contas continuam. Não dá para desfazer.`,
      acao: 'Excluir equipe',
    })
    if (ok && await executar(() => api.excluirEquipe(usuario, sel.id), 'Equipe excluída')) setAberta(null)
  }

  return (
    <>
      <Cabecalho titulo="Equipes" sub="Toque numa equipe para ver o elenco" />
      <Segmentado opcoes={FILTROS} valor={modalidade} onChange={setModalidade} rotulo="Filtrar por modalidade" className="lateral:max-w-[340px]" />
      <CampoSelecao rotulo="Turma" className="mb-5 mt-4 lateral:max-w-[340px]" value={turma} onChange={(e) => setTurma(e.target.value)} opcoes={[{ valor: '', rotulo: 'Todas as turmas' }, ...TURMAS.map((t) => ({ valor: t, rotulo: t }))]} />
      {carregando && <Carregando linhas={1} altura={320} />}
      {erro && !grupos && <Falha mensagem={erro} onTentar={recarregar} />}
      {grupos && (filtrados.length === 0 ? <Vazio titulo="Nenhuma equipe encontrada">{grupos.length ? 'Mude os filtros para ver outras.' : 'Os líderes criam as equipes na área deles.'}</Vazio> : (
        <ul className="lista">
          {filtrados.map((g) => (
            <li key={g.id} className="relative">
              <button type="button" className="linha" onClick={() => { setFalha(''); setAberta(g.id) }}>
                <Escudo equipe={g} />
                <NomeEquipe equipe={g} extra={nomeModalidade(g.modalidade)} />
                <span className="ml-auto shrink-0 text-[15px] text-texto-2">{contar(g.membros.length)}</span>
                <Icone nome="seta" className="!h-4 !w-4 text-texto-2" />
              </button>
            </li>
          ))}
        </ul>
      ))}

      <Painel aberto={!!sel} onFechar={() => setAberta(null)} fechar="Fechar" titulo={sel && nomeCurto(sel)} sub={sel && `${nomeModalidade(sel.modalidade)} · ${sel.turma}`}>
        {sel && (
          <div aria-busy={ocupado}>
            <ul className="lista">
              {sel.membros.map((m) => (
                <li key={m.id} className="relative">
                  <button type="button" className="linha" disabled={ocupado} onClick={() => acoesDoMembro(m)}>
                    <Avatar nome={m.nome} foto={m.foto} />
                    <span className="min-w-0">
                      <span className="block font-medium leading-tight">{m.nome}</span>
                      <span className="block break-words text-[13px] text-texto-2">RA {m.matricula}{m.email && ` · ${m.email}`}</span>
                    </span>
                    {m.funcao === 'lider' ? <span className="ml-auto shrink-0 rounded-full bg-ouro-bg px-2.5 py-1 text-[13px] font-semibold text-ouro-texto">Líder</span> : <Icone nome="seta" className="ml-auto !h-4 !w-4 text-texto-2" />}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mx-4 mb-4 mt-2 text-[13px] text-texto-2">Toque numa pessoa para torná-la líder ou remover da equipe.</p>
            {falha && <div className="mb-2"><Aviso tom="erro">{falha}</Aviso></div>}
            <Botao variante="perigo" className="w-full" disabled={ocupado} onClick={excluirEquipe}>Excluir equipe</Botao>
          </div>
        )}
      </Painel>
    </>
  )
}
