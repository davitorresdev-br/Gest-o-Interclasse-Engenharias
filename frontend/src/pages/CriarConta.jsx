import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import Segmentado from '../components/Segmentado'
import CampoTexto from '../components/CampoTexto'
import CampoSelecao from '../components/CampoSelecao'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import { useAuth } from '../context/AuthContext'
import { useAvisos } from '../context/AvisosContext'
import { PERFIS, TURMAS, SEMESTRES, nomeEquipePorSemestre } from '../data/constantes'
import * as api from '../services/api'

const TIPOS = [{ id: PERFIS.MEMBRO, nome: 'Membro' }, { id: PERFIS.LIDER, nome: 'Líder de equipe' }]
const INICIAL = { nome: '', email: '', matricula: '', turma: '', semestre: '', senha: '', confirmacao: '' }

export default function CriarConta() {
  const navigate = useNavigate()
  const { entrar } = useAuth()
  const { avisar } = useAvisos()
  const [perfil, setPerfil] = useState(PERFIS.MEMBRO)
  const [form, setForm] = useState(INICIAL)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const lider = perfil === PERFIS.LIDER

  const campo = (chave) => ({ value: form[chave], onChange: (e) => setForm({ ...form, [chave]: e.target.value }), erro: erros[chave] })

  function validar() {
    const v = {}
    if (form.nome.trim().split(/\s+/).length < 2) v.nome = 'Informe nome e sobrenome.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) v.email = 'Informe um e-mail válido.'
    if (!/^\d{6,12}$/.test(form.matricula.trim())) v.matricula = 'Use apenas números (6 a 12 dígitos).'
    if (!form.turma) v.turma = 'Selecione a turma.'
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
    if (Object.keys(v).length) {
      const alvo = e.currentTarget
      setTimeout(() => alvo.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    setEnviando(true)
    try {
      await api.criarConta({ ...form, perfil })
      await entrar(form.email, form.senha)
      // Cada um cai na tela que mostra o próximo passo: o líder cria a equipe, o membro vê se já está em uma
      window.scrollTo(0, 0) // o formulário é comprido: sem isto a próxima tela abre rolada
      navigate(lider ? '/equipe' : '/conta', { replace: true })
      avisar(lider ? 'Conta criada. Agora crie sua equipe.' : 'Conta criada')
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  return (
    <AuthShell
      titulo="Criar conta"
      voltar={{ para: '/login', rotulo: 'Entrar' }}
      rodape={<>Já tem conta? <Link to="/login" className="font-semibold text-destaque">Entrar</Link></>}
    >
      <Segmentado opcoes={TIPOS} valor={perfil} onChange={setPerfil} rotulo="Tipo de conta" />
      <p className="mx-1 mb-5 mt-2 text-[13px] text-texto-2">
        {lider ? 'Você cria a equipe da sua turma, cadastra os membros e vê o desempenho dela.' : 'Você joga por uma equipe. Quem coloca você no elenco é o líder, pelo seu RA.'}
      </p>
      <form onSubmit={enviar} noValidate className="grid grid-cols-2 gap-4">
        <CampoTexto className="col-span-2" rotulo="Nome completo" autoComplete="name" placeholder="Ex.: Ana Clara Souza" {...campo('nome')} />
        <CampoTexto className="col-span-2" rotulo="E-mail institucional" type="email" autoComplete="email" autoCapitalize="none" placeholder="nome@senac.edu.br" {...campo('email')} />
        <CampoSelecao className="col-span-2" rotulo="Turma" {...campo('turma')} opcoes={[{ valor: '', rotulo: 'Selecione' }, ...TURMAS.map((t) => ({ valor: t, rotulo: t }))]} />
        <CampoTexto rotulo="RA (matrícula)" inputMode="numeric" placeholder="2023104512" {...campo('matricula')} onChange={(e) => setForm({ ...form, matricula: e.target.value.replace(/\D/g, '') })} />
        <CampoSelecao rotulo="Semestre" {...campo('semestre')} opcoes={[{ valor: '', rotulo: 'Selecione' }, ...SEMESTRES.map((s) => ({ valor: s, rotulo: `${s}º` }))]} />
        {lider && form.turma && form.semestre && <p className="col-span-2 -mt-1 ml-1 text-[13px] text-texto-2">Suas equipes vão se chamar <strong className="text-marinho">{nomeEquipePorSemestre(form.turma, form.semestre)}</strong>.</p>}
        <CampoTexto className="col-span-2" rotulo="Senha" type="password" autoComplete="new-password" dica="Mínimo de 6 caracteres" {...campo('senha')} />
        <CampoTexto className="col-span-2" rotulo="Repita a senha" type="password" autoComplete="new-password" {...campo('confirmacao')} />
        {erroGeral && <div className="col-span-2"><Aviso tom="erro">{erroGeral}</Aviso></div>}
        <Botao type="submit" carregando={enviando} className="col-span-2 mt-1">{enviando ? 'Criando conta…' : 'Criar conta'}</Botao>
      </form>
    </AuthShell>
  )
}
