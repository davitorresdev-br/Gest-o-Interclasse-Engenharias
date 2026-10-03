import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Guarda de rota no frontend: impede navegação de quem não tem o perfil exigido.
 * NÃO substitui a autorização no servidor — o Flask deve recusar (401/403)
 * qualquer requisição sem sessão válida ou com perfil insuficiente.
 */
export default function RotaProtegida({ perfis, children }) {
  const { usuario } = useAuth()
  const location = useLocation()
  if (!usuario || (perfis && !perfis.includes(usuario.perfil))) {
    return <Navigate to="/login" replace state={{ de: location.pathname, negado: !!usuario }} />
  }
  return children
}
