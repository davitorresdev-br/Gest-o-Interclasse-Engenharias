import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import * as api from '../services/api'

const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

export default function RedefinirSenha() {
  const location = useLocation()
  const navigate = useNavigate()
  const [etapa, setEtapa] = useState('pedir')
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [codigo, setCodigo] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [resposta, setResposta] = useState(null)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  function conferirEmail() {
    const ok = emailValido(email)
    setErroGeral('')
    setErros(ok ? {} : { email: 'Informe um e-mail válido.' })
    return ok
  }

  async function pedir(e) {
    e?.preventDefault()
    if (!conferirEmail()) return
    setEnviando(true)
    try {
      setResposta(await api.solicitarRedefinicao(email))
      setEtapa('confirmar')
    } catch (err) {
      setErroGeral(err.message)
    } finally {
      setEnviando(false)
    }
  }

  async function confirmar(e) {
    e.preventDefault()
    setErroGeral('')
    const v = {}
    if (!/^\d{6}$/.test(codigo.trim())) v.codigo = 'O código tem 6 dígitos.'
    if (senha.length < 6) v.senha = 'A senha precisa ter ao menos 6 caracteres.'
    if (confirmacao !== senha) v.confirmacao = 'As senhas não coincidem.'
    setErros(v)
    if (Object.keys(v).length) return
    setEnviando(true)
    try {
      await api.redefinirSenha(email, codigo, senha)
      navigate('/login', { replace: true, state: { email, mensagem: 'Senha redefinida. Entre com a nova senha. Se você usava a entrada sem senha, ative de novo em Conta.' } })
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  // Sem serviço de e-mail, o código fica só no servidor: a tela não promete uma mensagem que não chega
  const orientacao = !resposta ? null
    : resposta.codigoSimulado ? <>Ambiente de testes. Seu código é <strong>{resposta.codigoSimulado}</strong>.</>
      : resposta.envioDisponivel ? 'Se o e-mail estiver cadastrado, você recebe o código em instantes.'
        : 'Pedido registrado. O site ainda não envia e-mails: procure o Comitê das Engenharias para receber seu código. Ele vale por 15 minutos.'

  return (
    <AuthShell titulo="Nova senha" subtitulo={etapa === 'pedir' ? 'Informe o e-mail da sua conta para pedir um código.' : `Código para ${email}`} voltar={{ para: '/login', rotulo: 'Entrar' }}>
      {etapa === 'pedir' ? (
        <form onSubmit={pedir} noValidate className="grid gap-4">
          <CampoTexto rotulo="E-mail" type="email" autoComplete="email" autoCapitalize="none" placeholder="nome@senac.edu.br" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
          {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
          <Botao type="submit" carregando={enviando}>{enviando ? 'Pedindo…' : 'Pedir código'}</Botao>
          <Botao variante="cinza" onClick={() => { if (conferirEmail()) { setResposta(null); setEtapa('confirmar') } }}>Já tenho o código</Botao>
        </form>
      ) : (
        <form onSubmit={confirmar} noValidate className="grid gap-4">
          {orientacao && <Aviso>{orientacao}</Aviso>}
          <CampoTexto rotulo="Código de 6 dígitos" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} erro={erros.codigo} />
          <CampoTexto rotulo="Nova senha" type="password" autoComplete="new-password" dica="Mínimo de 6 caracteres" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
          <CampoTexto rotulo="Repita a nova senha" type="password" autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} erro={erros.confirmacao} />
          {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
          <Botao type="submit" carregando={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</Botao>
          <Botao variante="cinza" onClick={() => { setEtapa('pedir'); setErroGeral(''); setErros({}) }}>Pedir outro código</Botao>
        </form>
      )}
    </AuthShell>
  )
}
