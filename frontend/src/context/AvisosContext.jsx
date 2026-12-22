import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Painel from '../components/Painel'

const AvisosContext = createContext(null)
const DURACAO_MS = 6000

/**
 * avisar('Placar atualizado', { rotulo: 'Desfazer', aoTocar })  → aviso que some sozinho
 * await escolher({ titulo, texto, opcoes: [{ id, rotulo, perigo }] }) → id escolhido ou null
 * await confirmar({ titulo, texto, acao, perigo }) → true ou false
 */
export function AvisosProvider({ children }) {
  const [aviso, setAviso] = useState(null)
  const [pergunta, setPergunta] = useState(null)
  const caixa = useRef(null)
  const relogio = useRef(null)
  const resposta = useRef(null)

  const fecharAviso = useCallback(() => { clearTimeout(relogio.current); setAviso(null) }, [])
  const avisar = useCallback((texto, { rotulo, aoTocar } = {}) => {
    clearTimeout(relogio.current)
    setAviso({ texto, rotulo, aoTocar, vez: Date.now() })
    relogio.current = setTimeout(() => setAviso(null), DURACAO_MS)
  }, [])

  const responder = useCallback((valor) => { setPergunta(null); resposta.current?.(valor); resposta.current = null }, [])
  const escolher = useCallback((p) => new Promise((r) => { resposta.current?.(null); resposta.current = r; setPergunta(p) }), [])
  const confirmar = useCallback(({ titulo, texto, acao, perigo = true }) => escolher({ titulo, texto, opcoes: [{ id: 'sim', rotulo: acao, perigo }] }).then((r) => r === 'sim'), [escolher])

  // popover: fica por cima dos painéis abertos
  useEffect(() => {
    const c = caixa.current
    if (!c?.showPopover) return
    if (c.matches(':popover-open')) c.hidePopover()
    if (aviso) c.showPopover()
  }, [aviso])

  const valor = useMemo(() => ({ avisar, fecharAviso, escolher, confirmar }), [avisar, fecharAviso, escolher, confirmar])
  return (
    <AvisosContext.Provider value={valor}>
      {children}
      <p className="sr-only" role="status">{aviso?.texto}</p>
      <div ref={caixa} popover="manual" className="aviso-flutuante">
        <span>{aviso?.texto}</span>
        {aviso?.rotulo && (
          <button type="button" className="-my-1.5 -mr-3 min-h-11 px-3 font-semibold text-[#ffd873]" onClick={() => { aviso.aoTocar(); fecharAviso() }}>{aviso.rotulo}</button>
        )}
      </div>
      <Painel escolha aberto={!!pergunta} onFechar={() => responder(null)} titulo={pergunta?.titulo} sub={pergunta?.texto}>
        {pergunta?.opcoes.map((o) => (
          <button key={o.id} type="button" className={`bt ${o.perigo ? 'bt-perigo-cheio' : 'bt-claro'}`} onClick={() => responder(o.id)}>{o.rotulo}</button>
        ))}
        <button type="button" autoFocus className="bt bt-cinza" onClick={() => responder(null)}>Cancelar</button>
      </Painel>
    </AvisosContext.Provider>
  )
}

export const useAvisos = () => useContext(AvisosContext)
