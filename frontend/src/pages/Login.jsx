import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import SeletorPerfil from '../components/SeletorPerfil'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import { useAuth } from '../context/AuthContext'
import { PERFIS } from '../data/constantes'

export const rotaInicial = (perfil) =>
  perfil === PERFIS.COMITE ? '/comite' : perfil === PERFIS.MEMBRO ? '/membro/chaveamento' : '/lider/cadastro'

export default function Login() {
  const { entrar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [perfil, setPerfil] = useState(PERFIS.LIDER)
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [senha, setSenha] = useState('')
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = {}
    if (!email.trim()) novos.email = 'Informe seu e-mail.'
    if (!senha) novos.senha = 'Informe sua senha.'
    setErros(novos)
    setErroGeral('')
    if (Object.keys(novos).length) return
    setEnviando(true)
    try {
      const u = await entrar(email, senha, perfil)
      navigate(rotaInicial(u.perfil), { replace: true })
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Interclasse das Engenharias"
      subtitulo={perfil === PERFIS.LIDER ? 'Acesso de Líderes de Equipe' : 'Acesso de Membros de Equipe'}
      rodape={
        <>
          Ainda não tem conta?{' '}
          <Link to="/criar-conta" state={{ perfil }} className="font-semibold text-primario underline-offset-4 hover:underline">Criar conta</Link>
          <span className="mx-2 text-borda">|</span>
          <Link to="/estatisticas" className="hover:text-marinho">Ver estatísticas</Link>
        </>
      }
    >
      {location.state?.negado && <div className="mt-6"><Aviso tom="erro">Seu perfil não tem acesso a essa área. Entre com outra conta.</Aviso></div>}
      {location.state?.mensagem && <div className="mt-6"><Aviso tom="sucesso">{location.state.mensagem}</Aviso></div>}

      <SeletorPerfil valor={perfil} onChange={(p) => { setPerfil(p); setErroGeral('') }} />

      <form onSubmit={enviar} noValidate className="mt-6 space-y-5">
        <CampoTexto rotulo="E-mail" type="email" autoComplete="email" placeholder="nome@senac.edu.br" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
        <div>
          <CampoTexto rotulo="Senha" type="password" autoComplete="current-password" placeholder="••••••" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
          <div className="mt-2 text-right">
            <Link to="/redefinir-senha" state={{ email }} className="text-sm font-medium text-destaque underline-offset-4 hover:underline">Esqueceu sua senha?</Link>
          </div>
        </div>
        {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
        <Botao type="submit" carregando={enviando} className="w-full">
          {enviando ? 'Entrando…' : `Entrar como ${perfil === PERFIS.LIDER ? 'líder' : 'membro'}`}
        </Botao>
      </form>
    </AuthShell>
  )
}
