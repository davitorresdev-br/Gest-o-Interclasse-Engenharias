// Animações curtas com a API nativa do navegador. Tudo é pulado com "Reduzir movimento".
const CURVA = 'cubic-bezier(0.32, 0.72, 0, 1)'

export const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const espera = (ms) => new Promise((r) => { setTimeout(r, reduzido() ? 0 : ms) })

// O relógio garante o fim mesmo com a aba do navegador escondida, quando a animação fica parada
export function anima(el, quadros, ms, opcoes = {}) {
  if (!el || reduzido()) return Promise.resolve()
  const a = el.animate(quadros, { duration: ms, easing: CURVA, ...opcoes })
  return Promise.race([a.finished.catch(() => {}), espera(ms + 60)])
}

const ZERO = { height: 0, opacity: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }
function cheio(el) {
  const c = getComputedStyle(el)
  return { height: `${el.offsetHeight}px`, opacity: 1, marginTop: c.marginTop, marginBottom: c.marginBottom, paddingTop: c.paddingTop, paddingBottom: c.paddingBottom }
}

export function recolher(el) {
  const de = cheio(el)
  el.style.overflow = 'hidden'
  return anima(el, [de, ZERO], 320, { fill: 'forwards' })
}

export async function abrir(el) {
  const ate = cheio(el)
  el.style.overflow = 'hidden'
  await anima(el, [ZERO, ate], 320)
  el.style.overflow = ''
}
