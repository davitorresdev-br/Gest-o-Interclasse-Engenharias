import { useLayoutEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PERFIS } from '../data/constantes'
import usePilula from '../hooks/usePilula'
import { anima } from '../lib/anima'
import { areaDoCaminho } from '../lib/rotas'
import Icone, { Marca } from './Icone'

const CONTA = ['/conta', 'Conta', 'conta']
const PUBLICAS = [['/jogos', 'Jogos', 'jogos'], ['/classificacao', 'Classificação', 'tabela'], ['/chaves', 'Chaves', 'chaves']]
const ABAS = {
  publico: [...PUBLICAS, ['/regras', 'Regras', 'regras'], CONTA],
  lider: [...PUBLICAS, ['/equipe', 'Minha equipe', 'equipes'], CONTA],
  comite: [['/comite/partidas', 'Partidas', 'jogos'], ['/comite/equipes', 'Equipes', 'equipes'], ['/comite/destaques', 'Destaques', 'destaques'], CONTA],
  admin: [['/admin', 'Contas', 'comite'], CONTA],
}

export default function Casca() {
  const { usuario } = useAuth()
  const { pathname } = useLocation()
  const area = areaDoCaminho(pathname, usuario)
  const abas = ABAS[area === 'publico' && usuario?.perfil === PERFIS.LIDER ? 'lider' : area]
  const nav = usePilula()
  const main = useRef(null)
  const antes = useRef({ pathname, abas })

  // Troca de aba: entra de leve pelo lado da aba escolhida
  useLayoutEffect(() => {
    if (antes.current.pathname === pathname) return
    const posicao = (l, c) => l.findIndex(([p]) => p === c)
    const d = antes.current.abas === abas ? Math.sign(posicao(abas, pathname) - posicao(abas, antes.current.pathname)) * 18 : 0
    antes.current = { pathname, abas }
    window.scrollTo(0, 0)
    const eixo = window.innerWidth >= 820 ? 'Y' : 'X'
    anima(main.current, [{ opacity: 0, transform: `translate${eixo}(${d}px)` }, { opacity: 1, transform: 'none' }], 260)
  }, [pathname, abas])

  return (
    <div className="casca">
      <nav ref={nav} aria-label="Seções" className="abas">
        <i className="pilula" />
        <div className="abas-topo"><Marca /><span>Interclasse das Engenharias</span></div>
        {abas.map(([para, nome, icone]) => <NavLink key={para} to={para} className="aba"><Icone nome={icone} />{nome}</NavLink>)}
      </nav>
      <main ref={main} className="conteudo"><Outlet /></main>
    </div>
  )
}
