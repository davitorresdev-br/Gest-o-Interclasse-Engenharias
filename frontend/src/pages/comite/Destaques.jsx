import { useEffect, useRef, useState } from 'react'
import Cabecalho from '../../components/Cabecalho'
import CampoTexto from '../../components/CampoTexto'
import CampoSelecao from '../../components/CampoSelecao'
import Botao from '../../components/Botao'
import Aviso from '../../components/Aviso'
import Icone from '../../components/Icone'
import { Carregando, Falha, Vazio } from '../../components/Estado'
import { nomeModalidade } from '../../data/constantes'
import { useEquipes } from '../../context/EquipesContext'
import { useAuth } from '../../context/AuthContext'
import { useAvisos } from '../../context/AvisosContext'
import useDados from '../../hooks/useDados'
import { nomeCurto } from '../../lib/equipe'
import * as api from '../../services/api'

const MAXIMO = 5

export default function Destaques() {
  const { usuario } = useAuth()
  const { equipes } = useEquipes()
  const { avisar } = useAvisos()
  const { dados, erro, carregando, recarregar } = useDados(() => api.obterEstatisticas())
  const [lista, setLista] = useState([])
  const [publicado, setPublicado] = useState('[]')
  const [falha, setFalha] = useState('')
  const [salvando, setSalvando] = useState(false)
  const proximo = useRef(0)
  const comChave = (d) => ({ nome: '', equipeId: '', marca: '', ...d, chave: ++proximo.current })
  const semChave = (l) => l.map(({ nome, equipeId, marca }) => ({ nome, equipeId, marca }))
  useEffect(() => { if (dados) { setLista(dados.destaques.map(comChave)); setPublicado(JSON.stringify(semChave(dados.destaques))) } }, [dados])

  const alterar = (i, campo) => (e) => setLista((l) => l.map((d, j) => (j === i ? { ...d, [campo]: e.target.value } : d)))
  const mover = (i, dir) => setLista((l) => { const n = [...l]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; return n })
  const mudou = JSON.stringify(semChave(lista)) !== publicado
  const opcoes = [{ valor: '', rotulo: 'Selecione' }, ...equipes.map((e) => ({ valor: e.id, rotulo: `${nomeCurto(e)} · ${nomeModalidade(e.modalidade)}` }))]

  async function publicar() {
    if (lista.some((d) => !d.nome.trim() || !d.equipeId || !d.marca.trim())) return setFalha('Preencha nome, equipe e marca de todos os destaques.')
    setFalha('')
    setSalvando(true)
    try {
      await api.salvarDestaques(usuario, semChave(lista))
      setPublicado(JSON.stringify(semChave(lista)))
      avisar('Destaques publicados')
    } catch (err) {
      setFalha(err.message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="max-w-[720px]">
      <Cabecalho titulo="Destaques" sub="Aparecem na página Classificação" />
      {carregando && <Carregando linhas={3} altura={150} />}
      {erro && !dados && <Falha mensagem={erro} onTentar={recarregar} />}
      {dados && (
        <>
          {lista.length === 0 && <Vazio titulo="Nenhum destaque">Adicione até {MAXIMO} atletas.</Vazio>}
          <ol className="grid gap-3">
            {lista.map((d, i) => (
              <li key={d.chave} className="rounded-[22px] bg-[#e9e9ef] p-4 pt-2">
                <div className="mb-1 flex items-center">
                  <h2 className="mr-auto text-[20px] font-semibold">{i + 1}º</h2>
                  <button type="button" aria-label={`Subir ${d.nome || `destaque ${i + 1}`}`} disabled={i === 0} onClick={() => mover(i, -1)} className="grid h-11 w-11 place-items-center text-destaque disabled:text-[#8b92a0]"><Icone nome="cima" /></button>
                  <button type="button" aria-label={`Descer ${d.nome || `destaque ${i + 1}`}`} disabled={i === lista.length - 1} onClick={() => mover(i, 1)} className="grid h-11 w-11 place-items-center text-destaque disabled:text-[#8b92a0]"><Icone nome="baixo" /></button>
                  <button type="button" aria-label={`Remover ${d.nome || `destaque ${i + 1}`}`} onClick={() => setLista((l) => l.filter((x) => x.chave !== d.chave))} className="grid h-11 w-11 place-items-center text-erro"><Icone nome="fechar" /></button>
                </div>
                <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-3">
                  <CampoTexto rotulo="Atleta" value={d.nome} maxLength={80} onChange={alterar(i, 'nome')} />
                  <CampoTexto rotulo="Marca" placeholder="Ex.: 7 gols" value={d.marca} maxLength={40} onChange={alterar(i, 'marca')} />
                  <CampoSelecao className="col-span-2" rotulo="Equipe" value={d.equipeId} onChange={alterar(i, 'equipeId')} opcoes={opcoes} />
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 grid gap-2.5">
            {falha && <Aviso tom="erro">{falha}</Aviso>}
            {lista.length < MAXIMO && <Botao variante="secundario" onClick={() => setLista((l) => [...l, comChave({})])}>Adicionar destaque</Botao>}
            <Botao carregando={salvando} disabled={!mudou} onClick={publicar}>{salvando ? 'Publicando…' : mudou ? 'Publicar destaques' : 'Tudo publicado'}</Botao>
          </div>
        </>
      )}
    </div>
  )
}
