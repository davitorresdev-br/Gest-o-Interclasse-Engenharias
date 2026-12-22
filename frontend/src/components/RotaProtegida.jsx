import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { podeAbrir } from '../lib/rotas'
import { Carregando } from './Estado'

/**
 * Guarda de rota no frontend: espera a sessão ser conferida e só então decide.
 * NÃO substitui a autorização no servidor, que recusa (401/403) quem não tem permissão.
 */
export default function RotaProtegida() {
  const { usuario, carregando } = useAuth()
  const { pathname, search } = useLocation()
  if (carregando) return <div className="pt-24"><Carregando /></div>
  if (!usuario || !podeAbrir(usuario, pathname)) return <Navigate to="/login" replace state={{ de: pathname + search, negado: !!usuario }} />
  return <Outlet />
}
