import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { anima } from '../lib/anima'

/** Marcação que desliza até o item ativo. Uso: <nav ref={ref}><i className="pilula" />…</nav> */
export default function usePilula() {
  const ref = useRef(null)
  const onde = useRef(null)

  const medir = useCallback((animar) => {
    const p = ref.current?.querySelector('.pilula')
    const ativo = ref.current?.querySelector('[aria-pressed="true"], [aria-current="page"]')
    if (!p) return
    p.style.opacity = ativo ? 1 : 0
    if (!ativo) { onde.current = null; return }
    const q = { transform: `translate(${ativo.offsetLeft}px, ${ativo.offsetTop}px)`, width: `${ativo.offsetWidth}px`, height: `${ativo.offsetHeight}px` }
    const antes = onde.current
    Object.assign(p.style, q)
    onde.current = q
    if (animar && antes && antes.transform !== q.transform) anima(p, [antes, q], 320)
  }, [])

  useLayoutEffect(() => medir(true))
  useEffect(() => {
    const ro = new ResizeObserver(() => medir(false))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [medir])

  return ref
}
