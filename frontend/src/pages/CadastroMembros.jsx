import { useEffect, useMemo, useRef, useState } from 'react'
import Tabs from '../components/Tabs'
import Card from '../components/Card'
import CampoTexto from '../components/CampoTexto'
import Botao from '../components/Botao'
import Aviso from '../components/Aviso'
import Selo from '../components/Selo'
import FigurinhaMembro from '../components/FigurinhaMembro'
import TituloPagina from '../components/TituloPagina'
import CriarEquipe from '../components/CriarEquipe'
import { MODALIDADES, nomeModalidade } from '../data/constantes'
import { equipes } from '../data/equipes'
import { useAuth } from '../context/AuthContext'
import * as api from '../services/api'

const lerImagem = (arquivo) =>
  new Promise((resolve, reject) => {
    if (!arquivo?.type.startsWith('image/')) return reject(new Error('Envie um arquivo de imagem.'))
    const leitor = new FileReader()
    leitor.onload = () => resolve(leitor.result)
    leitor.readAsDataURL(arquivo)
  })

// Botão sobre a figurinha para trocar a foto de um membro já cadastrado
function TrocarFoto({ membro, destaque, onSelecionar, enviando }) {
  const rotulo = membro.foto ? 'Trocar foto' : destaque ? 'Adicionar sua foto' : 'Adicionar foto'
  return (
    <label
      className={`absolute inset-x-2 bottom-2 z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold shadow-card transition focus-within:opacity-100 focus-within:ring-2 focus-within:ring-white ${
        destaque && !membro.foto ? 'bg-ouro text-marinho opacity-100' : 'bg-white/95 text-primario opacity-0 group-hover:opacity-100'
      }`}
    >
      {enviando ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" /> : <span aria-hidden>📷</span>}
      {enviando ? 'Enviando…' : rotulo}
      <input type="file" accept="image/*" className="sr-only" disabled={enviando} onChange={(e) => { onSelecionar(e.target.files?.[0]); e.target.value = '' }} aria-label={`${rotulo} de ${membro.nome}`} />
    </label>
  )
}

const MSG_DUPLICADO = 'Este membro já está cadastrado em uma equipe desta modalidade'

export default function CadastroMembros() {
  const { usuario } = useAuth()
  const [modalidade, setModalidade] = useState('futsal')
  const [membros, setMembros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [nome, setNome] = useState('')
  const [matricula, setMatricula] = useState('')
  const [foto, setFoto] = useState(null)
  const [erros, setErros] = useState({})
  const [sucesso, setSucesso] = useState('')
  const [erroEnvio, setErroEnvio] = useState('')
  const [enviando, setEnviando] = useState(false)
  const inputFoto = useRef(null)
  const [, setVersaoEquipes] = useState(0)
  const [fotoEnviando, setFotoEnviando] = useState(null)
  const [msgFoto, setMsgFoto] = useState(null)

  const equipe = equipes.find((e) => e.modalidade === modalidade && e.liderId === usuario.id)

  useEffect(() => {
    if (!equipe) return setMembros([])
    setCarregando(true)
    api.listarMembros(equipe.id).then((lista) => {
      setMembros(lista)
      setCarregando(false)
    })
  }, [equipe?.id])

  useEffect(() => {
    setNome(''); setMatricula(''); setFoto(null); setErros({}); setSucesso(''); setErroEnvio(''); setMsgFoto(null)
  }, [modalidade])

  // Checagem em tempo real: só acusa conflito em OUTRA equipe da MESMA modalidade
  const conflito = useMemo(() => (equipe ? api.encontrarConflitoModalidade(matricula, equipe.id) : null), [matricula, equipe?.id])

  function escolherFoto(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    lerImagem(arquivo)
      .then((url) => { setFoto(url); setErros((v) => ({ ...v, foto: undefined })) })
      .catch((err) => setErros((v) => ({ ...v, foto: err.message })))
  }

  async function trocarFotoMembro(membro, arquivo) {
    if (!arquivo) return
    setMsgFoto(null)
    setFotoEnviando(membro.id)
    try {
      const url = await lerImagem(arquivo)
      const atualizado = await api.atualizarFotoMembro(usuario, membro.id, url)
      setMembros((lista) => lista.map((m) => (m.id === atualizado.id ? atualizado : m)))
      setMsgFoto({ tom: 'sucesso', texto: membro.funcao === 'lider' ? 'Sua foto foi atualizada em todas as suas equipes.' : `Foto de ${membro.nome} atualizada.` })
    } catch (err) {
      setMsgFoto({ tom: 'erro', texto: err.message })
    } finally {
      setFotoEnviando(null)
    }
  }

  async function enviar(e) {
    e.preventDefault()
    setSucesso(''); setErroEnvio('')
    const novos = {}
    if (!nome.trim()) novos.nome = 'Informe o nome completo.'
    if (!matricula.trim()) novos.matricula = 'Informe o RA/Matrícula.'
    else if (!/^\d{6,12}$/.test(matricula.trim())) novos.matricula = 'Use apenas números (6 a 12 dígitos).'
    setErros(novos)
    if (Object.keys(novos).length || conflito) return
    setEnviando(true)
    try {
      const novo = await api.cadastrarMembro(usuario, { equipeId: equipe.id, nome, matricula, foto })
      setMembros((lista) => [...lista, novo])
      setSucesso(`${novo.nome} entrou para o álbum da equipe ${equipe.nome}.`)
      setNome(''); setMatricula(''); setFoto(null)
      if (inputFoto.current) inputFoto.current.value = ''
    } catch (err) {
      setErroEnvio(err.message)
    } finally {
      setEnviando(false)
    }
  }

  const nomeMod = nomeModalidade(modalidade)

  return (
    <>
      <TituloPagina sobretitulo="Painel do Líder" titulo="Cadastro de Membros">
        <Tabs opcoes={MODALIDADES} ativa={modalidade} onChange={setModalidade} rotulo="Modalidade" />
      </TituloPagina>

      {!equipe ? (
        <CriarEquipe
          key={modalidade}
          modalidadeInicial={modalidade}
          modalidadesLivres={MODALIDADES.filter((m) => !equipes.some((e) => e.liderId === usuario.id && e.modalidade === m.id)).map((m) => m.id)}
          onCriada={(nova) => { setVersaoEquipes((v) => v + 1); setModalidade(nova.modalidade); setTimeout(() => setSucesso(`Equipe ${nova.nome} criada! Agora cadastre os membros.`)) }}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,440px)_1fr]">
          <Card titulo={`Adicionar membro — Equipe de ${nomeMod}`} className="self-start lg:sticky lg:top-24">
            <form onSubmit={enviar} noValidate className="space-y-5">
              <CampoTexto rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} placeholder="Ex.: Ana Clara Souza" />
              <CampoTexto rotulo="RA/Matrícula" inputMode="numeric" value={matricula} onChange={(e) => setMatricula(e.target.value.replace(/\D/g, ''))} erro={erros.matricula} placeholder="Ex.: 2023104512" />

              <div>
                <span className="mb-1.5 block text-sm font-medium text-marinho">Foto da figurinha</span>
                <div className="grid grid-cols-[1fr_120px] gap-4">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-destaque/60 bg-claro/40 px-4 py-6 text-center transition hover:border-destaque hover:bg-claro focus-within:ring-4 focus-within:ring-destaque/20">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-xl text-primario shadow-card">+</span>
                    <span className="mt-2 text-sm font-semibold text-primario">{foto ? 'Trocar foto' : 'Escolher foto'}</span>
                    <span className="mt-0.5 text-xs text-cinza">JPG ou PNG, formato retrato</span>
                    <input ref={inputFoto} type="file" accept="image/*" onChange={escolherFoto} className="sr-only" />
                  </label>
                  <FigurinhaMembro nome={nome} matricula={matricula} foto={foto} numero={membros.length + 1} vazia={!foto} />
                </div>
                {erros.foto && <p className="mt-1.5 text-xs text-erro">{erros.foto}</p>}
              </div>

              {conflito && <Aviso tom="erro">{MSG_DUPLICADO}</Aviso>}
              {erroEnvio && erroEnvio !== MSG_DUPLICADO && <Aviso tom="erro">{erroEnvio}</Aviso>}
              {sucesso && <Aviso tom="sucesso">{sucesso}</Aviso>}

              <Botao type="submit" carregando={enviando} disabled={!!conflito} className="w-full">
                {enviando ? 'Cadastrando…' : 'Cadastrar Membro'}
              </Botao>
            </form>
          </Card>

          <section aria-labelledby="titulo-album">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="titulo-album" className="text-lg font-semibold text-marinho">Álbum · {equipe.nome}</h2>
                <p className="text-sm text-cinza">{equipe.turma}{equipe.semestre ? ` · ${equipe.semestre}º semestre` : ''}</p>
              </div>
              <Selo tom="azul">{membros.length} {membros.length === 1 ? 'figurinha' : 'figurinhas'}</Selo>
            </div>
            {msgFoto && <div className="mb-5"><Aviso tom={msgFoto.tom}>{msgFoto.texto}</Aviso></div>}
            {carregando ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[4/6] animate-pulse rounded-xl bg-white/70" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
                {membros.map((m, i) => (
                  <FigurinhaMembro
                    key={m.id}
                    nome={m.nome}
                    matricula={m.matricula}
                    foto={m.foto}
                    numero={i + 1}
                    lider={m.funcao === 'lider'}
                    acao={<TrocarFoto membro={m} destaque={m.funcao === 'lider'} enviando={fotoEnviando === m.id} onSelecionar={(arq) => trocarFotoMembro(m, arq)} />}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
