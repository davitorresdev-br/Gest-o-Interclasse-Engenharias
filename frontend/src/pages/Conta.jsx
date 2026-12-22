import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Cabecalho from '../components/Cabecalho'
import Avatar from '../components/Avatar'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Painel from '../components/Painel'
import Aviso from '../components/Aviso'
import Icone from '../components/Icone'
import { Carregando, Falha } from '../components/Estado'
import Escudo, { NomeEquipe } from '../components/Escudo'
import { PERFIS, nomeModalidade, temPerfil } from '../data/constantes'
import { useAuth } from '../context/AuthContext'
import { useAvisos } from '../context/AvisosContext'
import { areaDoCaminho } from '../lib/rotas'
import useDados from '../hooks/useDados'
import * as api from '../services/api'

const ROTULO = { [PERFIS.LIDER]: 'Líder de equipe', [PERFIS.MEMBRO]: 'Membro de equipe', [PERFIS.COMITE]: 'Comitê das Engenharias', [PERFIS.ADMIN]: 'Administração' }

function Atalho({ para, icone, children }) {
  return <Link to={para} className="linha"><Icone nome={icone} className="text-destaque" /><span>{children}</span><Icone nome="seta" className="ml-auto !h-4 !w-4 text-texto-2" /></Link>
}

/** Responde a primeira dúvida de quem cria conta: "já estou em alguma equipe?" */
function MinhasEquipes({ usuario }) {
  const { dados, erro, carregando, recarregar } = useDados(() => api.minhasEquipes(), [usuario.id])
  return (
    <section className="mb-6">
      <h2 className="secao">Minhas equipes</h2>
      {carregando && <Carregando linhas={1} altura={64} />}
      {erro && !dados && <Falha mensagem={erro} onTentar={recarregar} />}
      {dados?.length === 0 && (
        <div className="cx px-4 py-3.5 text-[15px]">
          <strong className="font-semibold">Você ainda não está em nenhuma equipe.</strong>
          <p className="mt-1 text-texto-2">
            {usuario.perfil === PERFIS.LIDER ? 'Crie a sua na aba Minha equipe.' : <>Passe seu RA <strong className="text-marinho">{usuario.matricula}</strong> ao líder da sua turma. Quando ele adicionar você, a equipe aparece aqui.</>}
          </p>
        </div>
      )}
      {dados?.length > 0 && (
        <ul className="lista">
          {dados.map((e) => (
            <li key={e.id} className="relative">
              <div className="linha">
                <Escudo equipe={e} />
                <NomeEquipe equipe={e} extra={nomeModalidade(e.modalidade)} />
                {e.funcao === 'lider' && <span className="ml-auto shrink-0 rounded-full bg-ouro-bg px-2.5 py-1 text-[13px] font-semibold text-ouro-texto">Líder</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function EditarNome({ onSalvo }) {
  const { usuario, alterarNome } = useAuth()
  const [nome, setNome] = useState(usuario.nome)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  async function salvar(e) {
    e.preventDefault()
    setErro('')
    setSalvando(true)
    try {
      await alterarNome(nome)
      onSalvo()
    } catch (err) {
      setErro(err.message)
      setSalvando(false)
    }
  }
  return (
    <form onSubmit={salvar} noValidate className="grid gap-4">
      <CampoTexto rotulo="Nome" autoComplete="name" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <Botao type="submit" carregando={salvando} disabled={!nome.trim() || nome.trim() === usuario.nome}>Salvar nome</Botao>
    </form>
  )
}

export default function Conta() {
  const { usuario, carregando, sair } = useAuth()
  const { avisar } = useAvisos()
  const navigate = useNavigate()
  const [editando, setEditando] = useState(false)

  if (carregando) return <><Cabecalho titulo="Conta" /><Carregando /></>
  if (!usuario) {
    return (
      <div className="max-w-[520px]">
        <Cabecalho titulo="Conta" sub="Para acompanhar os jogos você não precisa de conta" />
        <div className="cx grid gap-2.5 p-5">
          <p className="mb-2 text-[15px] text-texto-2">Entre se você lidera uma equipe, joga por uma ou faz parte do Comitê.</p>
          <Link to="/login" className="bt bt-cheio">Entrar</Link>
          <Link to="/criar-conta" className="bt bt-claro">Criar conta</Link>
        </div>
      </div>
    )
  }

  const area = areaDoCaminho('/conta', usuario)
  const doComite = temPerfil(usuario, PERFIS.COMITE)
  const dados = [['E-mail', usuario.email], ['RA', usuario.matricula], ['Turma', usuario.turma], ['Semestre', usuario.semestre && `${usuario.semestre}º`]].filter(([, v]) => v)
  return (
    <div className="max-w-[520px]">
      <Cabecalho titulo="Conta" />
      <div className="lista mb-6">
        <button type="button" className="linha" onClick={() => setEditando(true)}>
          <Avatar nome={usuario.nome} tamanho={56} />
          <span className="min-w-0"><strong className="block text-[20px] font-semibold leading-tight">{usuario.nome}</strong><span className="text-[15px] text-texto-2">{ROTULO[usuario.perfil]}{doComite && usuario.perfil !== PERFIS.COMITE ? ' e Comitê' : ''}</span></span>
          <span className="ml-auto text-destaque">Editar</span>
        </button>
      </div>

      {usuario.matricula && <MinhasEquipes usuario={usuario} />}

      <div className="lista mb-6">
        {area !== 'comite' && doComite && <Atalho para="/comite/partidas" icone="comite">Ir para o Comitê</Atalho>}
        {area !== 'admin' && usuario.perfil === PERFIS.ADMIN && <Atalho para="/admin" icone="comite">Ir para a administração</Atalho>}
        {area !== 'publico' && usuario.perfil === PERFIS.LIDER && <Atalho para="/equipe" icone="equipes">Ir para minha equipe</Atalho>}
        {area !== 'publico' && <Atalho para="/jogos" icone="jogos">Ver páginas públicas</Atalho>}
        <Atalho para="/regras" icone="regras">Regras do campeonato</Atalho>
      </div>

      <dl className="lista">{dados.map(([r, v]) => <div key={r} className="linha"><dt className="shrink-0">{r}</dt><dd className="ml-auto min-w-0 break-words text-right text-texto-2">{v}</dd></div>)}</dl>
      <p className="mx-4 mb-6 mt-2 text-[13px] text-texto-2">Só o nome pode ser alterado aqui. Para corrigir outro dado, procure o Comitê.</p>

      <Botao variante="cinza" className="w-full !text-erro" onClick={() => { sair(); navigate('/jogos') }}>Sair</Botao>
      <Painel aberto={editando} onFechar={() => setEditando(false)} titulo="Editar nome"><EditarNome onSalvo={() => { setEditando(false); avisar('Nome atualizado') }} /></Painel>
    </div>
  )
}
