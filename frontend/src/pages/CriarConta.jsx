import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import SeletorPerfil from '../components/SeletorPerfil'
import CampoTexto from '../components/CampoTexto'
import CampoSelecao from '../components/CampoSelecao'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import { useAuth } from '../context/AuthContext'
import { PERFIS, TURMAS, SEMESTRES, nomeEquipePorSemestre } from '../data/constantes'
import { rotaInicial } from './Login'
import * as api from '../services/api'

const INICIAL = { nome: '', email: '', matricula: '', turma: TURMAS[0], semestre: '', senha: '', confirmacao: '' }

export default function CriarConta() {
  const location = useLocation()
  const navigate = useNavigate()
  const { entrar } = useAuth()
  const [perfil, setPerfil] = useState(location.state?.perfil ?? PERFIS.LIDER)
  const [form, setForm] = useState(INICIAL)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  const campo = (chave) => ({ value: form[chave], onChange: (e) => setForm({ ...form, [chave]: e.target.value }), erro: erros[chave] })

  function validar() {
    const v = {}
    if (form.nome.trim().split(/\s+/).length < 2) v.nome = 'Informe nome e sobrenome.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) v.email = 'Informe um e-mail válido.'
    if (!/^\d{6,12}$/.test(form.matricula.trim())) v.matricula = 'Use apenas números (6 a 12 dígitos).'
    if (!form.semestre) v.semestre = 'Selecione o semestre.'
    if (form.senha.length < 6) v.senha = 'A senha precisa ter ao menos 6 caracteres.'
    if (form.confirmacao !== form.senha) v.confirmacao = 'As senhas não coincidem.'
    return v
  }

  async function enviar(e) {
    e.preventDefault()
    setErroGeral('')
    const v = validar()
    setErros(v)
    if (Object.keys(v).length) return
    setEnviando(true)
    try {
      await api.criarConta({ ...form, perfil })
      const u = await entrar(form.email, form.senha, perfil)
      navigate(rotaInicial(u.perfil), { replace: true })
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      largura="max-w-[520px]"
      titulo="Criar conta"
      subtitulo="Cadastre-se para acompanhar sua equipe no Interclasse."
      rodape={<>Já tem conta? <Link to="/login" className="font-semibold text-primario underline-offset-4 hover:underline">Entrar</Link></>}
    >
      <SeletorPerfil valor={perfil} onChange={setPerfil} rotulo="Tipo de conta" />
      <p className="mt-2 text-xs text-cinza">
        {perfil === PERFIS.LIDER
          ? 'Líderes cadastram os membros da própria equipe e acessam as estatísticas privadas dela.'
          : 'Membros acompanham chaveamento, regulamento e estatísticas (somente leitura).'}
      </p>

      <form onSubmit={enviar} noValidate className="mt-6 grid gap-5 sm:grid-cols-2">
        <CampoTexto className="sm:col-span-2" rotulo="Nome completo" autoComplete="name" placeholder="Ex.: Ana Clara Souza" {...campo('nome')} />
        <CampoTexto className="sm:col-span-2" rotulo="E-mail institucional" type="email" autoComplete="email" placeholder="nome@senac.edu.br" {...campo('email')} />
        <CampoTexto rotulo="RA/Matrícula" inputMode="numeric" placeholder="2023104512" {...campo('matricula')} onChange={(e) => setForm({ ...form, matricula: e.target.value.replace(/\D/g, '') })} />
        <CampoSelecao rotulo="Turma" value={form.turma} onChange={(e) => setForm({ ...form, turma: e.target.value })} opcoes={TURMAS.map((t) => ({ valor: t, rotulo: t }))} />
        <div className="sm:col-span-2">
          <CampoSelecao rotulo="Semestre atual" value={form.semestre} onChange={(e) => setForm({ ...form, semestre: e.target.value })} opcoes={[{ valor: '', rotulo: 'Selecione' }, ...SEMESTRES.map((s) => ({ valor: s, rotulo: `${s}º semestre` }))]} />
          {erros.semestre ? (
            <p className="mt-1.5 text-xs text-erro">{erros.semestre}</p>
          ) : perfil === PERFIS.LIDER && form.semestre ? (
            <p className="mt-1.5 text-xs text-cinza">Suas equipes se chamarão <strong className="text-primario">{nomeEquipePorSemestre(form.turma, form.semestre)}</strong></p>
          ) : null}
        </div>
        <CampoTexto rotulo="Senha" type="password" autoComplete="new-password" dica="Mínimo de 6 caracteres" {...campo('senha')} />
        <CampoTexto rotulo="Confirmar senha" type="password" autoComplete="new-password" {...campo('confirmacao')} />
        {erroGeral && <div className="sm:col-span-2"><Aviso tom="erro">{erroGeral}</Aviso></div>}
        <Botao type="submit" carregando={enviando} className="sm:col-span-2">
          {enviando ? 'Criando conta…' : `Criar conta de ${perfil === PERFIS.LIDER ? 'líder' : 'membro'}`}
        </Botao>
      </form>
    </AuthShell>
  )
}
