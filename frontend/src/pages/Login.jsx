import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import { useAuth } from '../context/AuthContext'
import { podeAbrir, rotaInicial } from '../lib/rotas'

export default function Login() {
  const { entrar } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [email, setEmail] = useState(state?.email ?? '')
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
      const u = await entrar(email, senha)
      navigate(state?.de && podeAbrir(u, state.de.split('?')[0]) ? state.de : rotaInicial(u), { replace: true })
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Para líderes, membros de equipe e Comitê. Os jogos são abertos a todos."
      rodape={<>Ainda não tem conta? <Link to="/criar-conta" className="font-semibold text-destaque">Criar conta</Link></>}
    >
      {state?.negado && <div className="mb-5"><Aviso tom="erro">Sua conta não tem acesso a essa página. Entre com outra conta.</Aviso></div>}
      {state?.mensagem && <div className="mb-5"><Aviso tom="sucesso">{state.mensagem}</Aviso></div>}
      <form onSubmit={enviar} noValidate className="grid gap-4">
        <CampoTexto rotulo="E-mail" type="email" autoComplete="email" autoCapitalize="none" placeholder="nome@senac.edu.br" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
        <CampoTexto rotulo="Senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
        {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
        <Botao type="submit" carregando={enviando} className="mt-1 w-full">{enviando ? 'Entrando…' : 'Entrar'}</Botao>
        <Link to="/redefinir-senha" state={{ email }} className="inline-flex min-h-11 items-center justify-center text-destaque">Esqueci minha senha</Link>
      </form>
    </AuthShell>
  )
}
