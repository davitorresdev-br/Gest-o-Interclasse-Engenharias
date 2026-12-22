import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { reduzido } from '../lib/anima'

/**
 * Painel que sobe de baixo (no computador, janela central). Usa <dialog>: foco preso, Esc e fundo inerte são nativos.
 * O conteúdo fica guardado durante a saída, então quem usa pode limpar os próprios dados ao fechar.
 */
export default function Painel({ aberto, onFechar, titulo, sub, children, fechar = 'Cancelar', escolha = false }) {
  const ref = useRef(null)
  const id = useId()
  const [montado, setMontado] = useState(aberto)
  const [visivel, setVisivel] = useState(false)
  const guardado = useRef({})
  if (aberto) guardado.current = { titulo, sub, children }
  const c = guardado.current

  useEffect(() => {
    if (aberto) {
      if (montado) setVisivel(true)
      else setMontado(true)
      return undefined
    }
    setVisivel(false)
    const t = setTimeout(() => setMontado(false), reduzido() ? 0 : 380)
    return () => clearTimeout(t)
  }, [aberto])

  useLayoutEffect(() => {
    const d = ref.current
    if (!montado || !d) return undefined
    if (!d.open) d.showModal()
    d.getBoundingClientRect() // aplica a posição inicial antes de animar
    setVisivel(true)
    return () => d.close()
  }, [montado])

  // Arrastar o puxador para baixo fecha
  const y0 = useRef(null)
  const estreito = () => window.innerWidth < 820
  const mover = (e) => { if (y0.current !== null) ref.current.style.transform = `translateY(${Math.max(0, e.clientY - y0.current)}px)` }
  const soltar = (e) => {
    if (y0.current === null) return
    const desceu = e.clientY - y0.current
    y0.current = null
    ref.current.style.cssText = ''
    if (desceu > 110) onFechar()
  }

  if (!montado) return null
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={`painel ${escolha ? 'escolha' : ''} ${visivel ? 'on' : ''}`}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onFechar() } }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) onFechar()
      }}
    >
      {escolha ? (
        <div className="rounded-[28px] bg-white px-4 pb-3 pt-5 text-center">
          <h2 id={id} className="font-semibold">{c.titulo}</h2>
          {c.sub && <p className="mt-1.5 text-[15px] text-texto-2">{c.sub}</p>}
          <div className="mt-4 grid gap-2.5">{c.children}</div>
        </div>
      ) : (
        <>
          <div
            className="puxador"
            onPointerDown={(e) => { if (estreito()) { y0.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); ref.current.style.transition = 'none' } }}
            onPointerMove={mover}
            onPointerUp={soltar}
            onPointerCancel={soltar}
          />
          <div className="grid min-h-11 grid-cols-[90px_1fr_90px] items-center">
            <button type="button" onClick={onFechar} className="min-h-11 justify-self-start text-destaque">{fechar}</button>
            <h2 id={id} className="text-center font-semibold">{c.titulo}</h2>
          </div>
          {c.sub && <p className="text-center text-[13px] text-texto-2">{c.sub}</p>}
          <div className="mt-4">{c.children}</div>
        </>
      )}
    </dialog>
  )
}
