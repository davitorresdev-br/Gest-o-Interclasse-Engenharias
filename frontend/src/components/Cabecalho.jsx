import { useEffect, useState } from 'react'
import { Marca } from './Icone'

/** Título grande que passa para a barra de cima ao rolar. `acao` fica no canto direito. */
export default function Cabecalho({ titulo, sub, acao }) {
  const [rolou, setRolou] = useState(false)
  useEffect(() => {
    const ver = () => setRolou(window.scrollY > 40)
    ver()
    window.addEventListener('scroll', ver, { passive: true })
    return () => window.removeEventListener('scroll', ver)
  }, [])
  return (
    <>
      <div className={`barra ${rolou ? 'rolou' : ''}`}>
        <Marca />
        <span className="mini" aria-hidden="true">{titulo}</span>
        {acao}
      </div>
      <h1 className="titulo">{titulo}</h1>
      <p className="mb-4 mt-0.5 min-h-5 text-[15px] text-texto-2">{sub}</p>
    </>
  )
}
