import { useEffect, useState } from 'react'
import Cabecalho from '../components/Cabecalho'
import Segmentado from '../components/Segmentado'
import JogoAoVivo from '../components/JogoAoVivo'
import { JogosPorDia } from '../components/LinhaJogo'
import { Carregando, Falha, Vazio } from '../components/Estado'
import { MODALIDADES, STATUS_PARTIDA } from '../data/constantes'
import { useEquipes } from '../context/EquipesContext'
import useDados from '../hooks/useDados'
import useAoVivo from '../hooks/useAoVivo'
import { maisCedo, maisRecente } from '../lib/equipe'
import * as api from '../services/api'

// Página pública: só equipes, placares e datas. Elencos, matrículas e e-mails continuam restritos.
const FILTROS = [{ id: '', nome: 'Todos' }, ...MODALIDADES]
const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export default function Jogos() {
  const { recarregar: recarregarEquipes } = useEquipes()
  const { dados, erro, carregando, recarregar } = useDados(() => api.listarPartidas())
  const [modalidade, setModalidade] = useState('')
  const [em, setEm] = useState(null)
  useEffect(() => { if (dados) setEm(new Date()) }, [dados])

  const conectado = useAoVivo((tipo) => {
    if (tipo === 'equipes' || !tipo) recarregarEquipes().catch(() => {})
    recarregar({ silencioso: true })
  })

  const lista = (dados ?? []).filter((p) => !modalidade || p.modalidade === modalidade)
  const com = (s) => lista.filter((p) => p.status === s)
  const aoVivo = com(STATUS_PARTIDA.AO_VIVO)
  const proximos = maisCedo(com(STATUS_PARTIDA.AGENDADA))
  const resultados = maisRecente(com(STATUS_PARTIDA.ENCERRADA))
  const situacao = !em ? '' : conectado && !erro ? 'Os placares se atualizam sozinhos' : `Sem tempo real agora. Atualizado às ${hora(em)}`

  return (
    <>
      <Cabecalho titulo="Jogos" sub={situacao} />
      <Segmentado opcoes={FILTROS} valor={modalidade} onChange={setModalidade} rotulo="Filtrar por modalidade" className="lateral:max-w-[340px]" />
      <div className="mt-5">
        {carregando && <Carregando linhas={3} altura={150} />}
        {erro && !dados && <Falha mensagem={erro} onTentar={recarregar} />}
      </div>
      {dados && (
        <>
          {aoVivo.length > 0 && <div className={`mb-7 grid gap-4 ${aoVivo.length > 1 ? 'lateral:grid-cols-2' : ''}`}>{aoVivo.map((p) => <JogoAoVivo key={p.id} partida={p} />)}</div>}
          <div className="colunas">
            <section className="mb-7">
              <h2 className="secao">Próximos</h2>
              {proximos.length ? <JogosPorDia partidas={proximos} /> : <Vazio titulo="Nenhum jogo marcado">Quando o Comitê agendar, aparece aqui.</Vazio>}
            </section>
            <section>
              <h2 className="secao">Resultados</h2>
              {resultados.length ? <JogosPorDia partidas={resultados} /> : <Vazio titulo="Nenhum resultado ainda">Os placares finais aparecem aqui.</Vazio>}
            </section>
          </div>
        </>
      )}
    </>
  )
}
