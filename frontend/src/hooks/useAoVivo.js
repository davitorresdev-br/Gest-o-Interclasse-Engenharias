import { useEffect, useRef, useState } from 'react'

const URL_AO_VIVO = '/api/ao-vivo'

/**
 * Tempo real: o servidor avisa (Server-Sent Events) quando o Comitê salva algo.
 * `aoMudar(tipo)` recebe 'partidas', 'estatisticas', 'equipes' ou '' (atualizar tudo).
 * Se a conexão cair, consulta a cada 30 s; conectado, a cada 2 min. Pausa com a aba escondida.
 */
export default function useAoVivo(aoMudar) {
  const [conectado, setConectado] = useState(false)
  const chamar = useRef(aoMudar)
  chamar.current = aoMudar

  useEffect(() => {
    if (typeof window.EventSource !== 'function') return undefined
    const es = new EventSource(URL_AO_VIVO)
    const pendentes = new Set()
    let jaConectou = false
    let espera
    es.addEventListener('conectado', () => {
      setConectado(true)
      if (jaConectou) chamar.current('') // pode ter perdido algo enquanto estava fora
      jaConectou = true
    })
    es.addEventListener('atualizacao', (e) => {
      let tipo = ''
      try { tipo = JSON.parse(e.data).tipo } catch { /* sem detalhes: atualiza tudo */ }
      pendentes.add(tipo)
      clearTimeout(espera)
      espera = setTimeout(() => { pendentes.forEach((t) => chamar.current(t)); pendentes.clear() }, 250)
    })
    es.onerror = () => setConectado(false)
    return () => { es.close(); clearTimeout(espera) }
  }, [])

  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) chamar.current('') }, conectado ? 120_000 : 30_000)
    const aoVoltar = () => { if (!document.hidden) chamar.current('') }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', aoVoltar) }
  }, [conectado])

  return conectado
}
