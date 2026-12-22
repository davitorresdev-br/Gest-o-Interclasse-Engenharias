import { useState } from 'react'
import Cabecalho from '../components/Cabecalho'
import Segmentado from '../components/Segmentado'
import CampoTexto from '../components/CampoTexto'
import Avatar from '../components/Avatar'
import { Carregando, Falha, Vazio } from '../components/Estado'
import { PERFIS } from '../data/constantes'
import { useAuth } from '../context/AuthContext'
import { useAvisos } from '../context/AvisosContext'
import useDados from '../hooks/useDados'
import * as api from '../services/api'

const FILTROS = [{ id: '', nome: 'Todas' }, { id: PERFIS.LIDER, nome: 'Líderes' }, { id: PERFIS.MEMBRO, nome: 'Membros' }, { id: PERFIS.COMITE, nome: 'Comitê' }]
const passa = (c, filtro) => !filtro || (filtro === PERFIS.COMITE ? c.comite : c.perfil === filtro)
const CARGO = { [PERFIS.LIDER]: 'Líder', [PERFIS.MEMBRO]: 'Membro' }

// O Admin só define quem faz parte do Comitê. Líderes e membros entram no Comitê sem deixar de ser líder ou membro.
export default function Contas() {
  const { usuario } = useAuth()
  const { avisar, confirmar } = useAvisos()
  const { dados: contas, erro, carregando, recarregar, setDados } = useDados(() => api.listarContasComite(), [usuario.id])
  const [filtro, setFiltro] = useState('')
  const [busca, setBusca] = useState('')
  const [enviando, setEnviando] = useState(null)

  async function alterar(c) {
    if (c.institucional) return avisar('Esta é uma conta institucional e não muda aqui')
    const entrar = !c.comite
    const ok = await confirmar(entrar
      ? { titulo: `Adicionar ${c.nome} ao Comitê?`, texto: `A pessoa passa a gerenciar partidas, equipes e destaques${c.perfil === PERFIS.LIDER ? ', e continua liderando a equipe' : ''}.`, acao: 'Adicionar ao Comitê', perigo: false }
      : { titulo: `Remover ${c.nome} do Comitê?`, texto: `A conta continua como ${c.perfil === PERFIS.LIDER ? 'líder de equipe' : 'membro'}.`, acao: 'Remover do Comitê' })
    if (!ok) return
    setEnviando(c.id)
    try {
      const nova = await api.definirComite(usuario, c.id, entrar)
      setDados((l) => l.map((x) => (x.id === nova.id ? nova : x)))
      avisar(entrar ? `${nova.nome} entrou no Comitê` : `${nova.nome} saiu do Comitê`)
    } catch (err) {
      avisar(err.message)
    } finally {
      setEnviando(null)
    }
  }

  const termo = busca.trim().toLowerCase()
  const lista = (contas ?? []).filter((c) => passa(c, filtro) && (!termo || [c.nome, c.email, c.matricula].some((v) => v?.toLowerCase().includes(termo))))
  const total = (contas ?? []).filter((c) => c.comite).length

  return (
    <div className="max-w-[720px]">
      <Cabecalho titulo="Contas" sub={contas ? `${total} no Comitê. Toque numa conta para adicionar ou remover` : ''} />
      <Segmentado opcoes={FILTROS} valor={filtro} onChange={setFiltro} rotulo="Filtrar contas" />
      <CampoTexto rotulo="Buscar" type="search" className="mb-5 mt-4" placeholder="Nome, e-mail ou RA" value={busca} onChange={(e) => setBusca(e.target.value)} />
      {carregando && <Carregando linhas={1} altura={320} />}
      {erro && !contas && <Falha mensagem={erro} onTentar={recarregar} />}
      {contas && (lista.length === 0 ? <Vazio titulo="Nenhuma conta encontrada">Mude a busca ou o filtro.</Vazio> : (
        <ul className="lista">
          {lista.map((c) => (
            <li key={c.id} className="relative">
              <button type="button" className="linha" disabled={!!enviando} aria-busy={enviando === c.id} onClick={() => alterar(c)}>
                <Avatar nome={c.nome} />
                <span className="min-w-0">
                  <span className="block font-medium leading-tight">{c.nome}</span>
                  <span className="block break-words text-[13px] text-texto-2">{[CARGO[c.perfil], c.email].filter(Boolean).join(' · ')}</span>
                </span>
                {c.comite && <span className="ml-auto shrink-0 rounded-full bg-ouro-bg px-2.5 py-1 text-[13px] font-semibold text-ouro-texto">Comitê</span>}
              </button>
            </li>
          ))}
        </ul>
      ))}
    </div>
  )
}
