import { createContext, useContext, useState } from 'react'
import * as api from '../services/api'

/**
 * Autenticação SIMULADA. O perfil guardado aqui só controla a navegação no
 * frontend; o Flask precisa revalidar sessão e permissões em toda requisição.
 */
const AuthContext = createContext(null)
const CHAVE = 'interclasse:usuario'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(CHAVE))
    } catch {
      return null
    }
  })

  async function entrar(email, senha, perfil) {
    const u = await api.login(email, senha, perfil)
    sessionStorage.setItem(CHAVE, JSON.stringify(u))
    setUsuario(u)
    return u
  }

  function sair() {
    sessionStorage.removeItem(CHAVE)
    setUsuario(null)
  }

  return <AuthContext.Provider value={{ usuario, entrar, sair }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
