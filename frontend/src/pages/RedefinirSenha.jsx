import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import * as api from '../services/api'

const ETAPAS = ['E-mail', 'Nova senha']

export default function RedefinirSenha() {
  const location = useLocation()
  const navigate = useNavigate()
  const [etapa, setEtapa] = useState(0)
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [codigo, setCodigo] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [codigoSimulado, setCodigoSimulado] = useState(null)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function solicitar(e) {
    e?.preventDefault()
    setErroGeral('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErros({ email: 'Informe um e-mail válido.' })
    setErros({})
    setEnviando(true)
    const r = await api.solicitarRedefinicao(email)
    setCodigoSimulado(r.codigoSimulado)
    setEnviando(false)
    setEtapa(1)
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
      navigate('/login', { replace: true, state: { email, mensagem: 'Senha redefinida. Entre com a nova senha.' } })
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Redefinir senha"
      subtitulo={etapa === 0 ? 'Informe o e-mail da sua conta para receber um código de verificação.' : `Digite o código enviado para ${email} e escolha uma nova senha.`}
      rodape={<Link to="/login" className="font-semibold text-primario underline-offset-4 hover:underline">← Voltar para o login</Link>}
    >
      <ol className="mt-6 flex items-center gap-3 text-xs font-semibold">
        {ETAPAS.map((nome, i) => (
          <li key={nome} className={`flex items-center gap-2 ${i <= etapa ? 'text-primario' : 'text-cinza'}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full ${i < etapa ? 'bg-sucesso text-white' : i === etapa ? 'bg-primario text-white' : 'bg-fundo ring-1 ring-borda'}`}>{i < etapa ? '✓' : i + 1}</span>
            {nome}
            {i < ETAPAS.length - 1 && <span className="ml-1 h-px w-8 bg-borda" />}
          </li>
        ))}
      </ol>

      {etapa === 0 ? (
        <form onSubmit={solicitar} noValidate className="mt-6 space-y-5">
          <CampoTexto rotulo="E-mail" type="email" autoComplete="email" placeholder="nome@senac.edu.br" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
          <Botao type="submit" carregando={enviando} className="w-full">{enviando ? 'Enviando…' : 'Enviar código'}</Botao>
        </form>
      ) : (
        <form onSubmit={confirmar} noValidate className="mt-6 space-y-5">
          {/* Simulação: sem backend não há envio de e-mail, então o código é exibido aqui */}
          <Aviso tom="info">
            {codigoSimulado
              ? <>Se o e-mail estiver cadastrado, você receberá o código. <strong>Simulação: {codigoSimulado}</strong></>
              : 'Se o e-mail estiver cadastrado, você receberá o código em instantes.'}
          </Aviso>
          <CampoTexto rotulo="Código de verificação" inputMode="numeric" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} erro={erros.codigo} className="[&_input]:tracking-[0.4em] [&_input]:font-semibold" />
          <CampoTexto rotulo="Nova senha" type="password" autoComplete="new-password" dica="Mínimo de 6 caracteres" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
          <CampoTexto rotulo="Confirmar nova senha" type="password" autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} erro={erros.confirmacao} />
          {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
          <Botao type="submit" carregando={enviando} className="w-full">{enviando ? 'Salvando…' : 'Redefinir senha'}</Botao>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => { setEtapa(0); setErroGeral('') }} className="text-cinza hover:text-marinho">Trocar e-mail</button>
            <button type="button" onClick={solicitar} disabled={enviando} className="font-medium text-destaque hover:underline disabled:opacity-50">Reenviar código</button>
          </div>
        </form>
      )}
    </AuthShell>
  )
}
