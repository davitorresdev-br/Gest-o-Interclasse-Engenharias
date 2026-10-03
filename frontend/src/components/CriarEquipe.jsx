import { useState } from 'react'
import Card from './Card'
import CampoSelecao from './CampoSelecao'
import Botao from './Botao'
import Aviso from './Aviso'
import { MODALIDADES, nomeModalidade, nomeEquipePorSemestre } from '../data/constantes'
import { useAuth } from '../context/AuthContext'
import * as api from '../services/api'

export default function CriarEquipe({ modalidadeInicial, modalidadesLivres, onCriada }) {
  const { usuario } = useAuth()
  const [modalidade, setModalidade] = useState(modalidadeInicial)
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const nome = nomeEquipePorSemestre(usuario.turma, usuario.semestre)

  async function enviar(e) {
    e.preventDefault()
    setErroGeral('')
    setEnviando(true)
    try {
      onCriada(await api.criarEquipe(usuario, { modalidade }))
    } catch (err) {
      setErroGeral(err.message)
      setEnviando(false)
    }
  }

  const opcoesModalidade = MODALIDADES.filter((m) => modalidadesLivres.includes(m.id)).map((m) => ({ valor: m.id, rotulo: m.nome }))

  return (
    <div className="mx-auto grid max-w-4xl items-start gap-8 md:grid-cols-[1fr_1.2fr]">
      <div className="pt-2">
        <span className="inline-grid h-12 w-12 place-items-center rounded-xl bg-primario text-2xl font-bold text-white shadow-card">+</span>
        <h2 className="mt-5 text-xl font-bold tracking-tight text-marinho">Crie sua equipe de {nomeModalidade(modalidade)}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-cinza">
          Você ainda não lidera uma equipe nesta modalidade. O nome é definido automaticamente pela turma e pelo semestre do seu cadastro. Depois de criar, você entra como líder e pode montar o álbum de figurinhas.
        </p>
      </div>

      <Card titulo="Nova equipe">
        <form onSubmit={enviar} noValidate className="space-y-5">
          <div className="rounded-xl border border-destaque/30 bg-claro/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-cinza">Nome da equipe</p>
            <p className="mt-1 text-lg font-bold text-marinho">{nome}</p>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-cinza">Turma</dt><dd className="font-medium">{usuario.turma}</dd></div>
              <div><dt className="text-xs text-cinza">Semestre</dt><dd className="font-medium">{usuario.semestre}º semestre</dd></div>
            </dl>
          </div>
          <CampoSelecao rotulo="Modalidade" value={modalidade} onChange={(e) => setModalidade(e.target.value)} opcoes={opcoesModalidade} />
          {erroGeral && <Aviso tom="erro">{erroGeral}</Aviso>}
          <Botao type="submit" carregando={enviando} className="w-full">{enviando ? 'Criando equipe…' : 'Criar Equipe'}</Botao>
        </form>
      </Card>
    </div>
  )
}
