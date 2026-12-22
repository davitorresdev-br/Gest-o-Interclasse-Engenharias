import { createContext, useContext, useEffect, useState } from 'react'
import * as api from '../services/api'
import { usarPasskey } from '../lib/passkey'

/**
 * A sessão fica num cookie HttpOnly emitido pelo backend. O usuário guardado aqui
 * só controla a navegação; o servidor revalida sessão e perfil em toda requisição.
 */
const AuthContext = createContext(null)
const CHAVE = 'interclasse:usuario'

const lerCache = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE))
  } catch {
    return null
  }
}
const gravarCache = (u) => {
  try {
    if (u) sessionStorage.setItem(CHAVE, JSON.stringify(u))
    else sessionStorage.removeItem(CHAVE)
  } catch {
    /* navegação privada: segue sem cache */
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuarioEstado] = useState(lerCache)
  const [carregando, setCarregando] = useState(() => !lerCache())
  const setUsuario = (u) => { gravarCache(u); setUsuarioEstado(u) }

  // Confere no servidor se a sessão ainda vale (e pega o perfil atualizado, ex.: promovido a Comitê).
  // Consulta sempre, mesmo sem cache: numa aba nova o cookie continua válido.
  useEffect(() => {
    api.usuarioAtual()
      .then(setUsuario)
      .catch((err) => { if (err.codigo === 401) setUsuario(null) }) // servidor fora do ar não derruba quem já entrou
      .finally(() => setCarregando(false))
  }, [])

  useEffect(() => {
    const expirou = () => setUsuario(null)
    window.addEventListener('interclasse:sessao-expirada', expirou)
    return () => window.removeEventListener('interclasse:sessao-expirada', expirou)
  }, [])

  async function entrar(email, senha) {
    const u = await api.login(email, senha)
    setUsuario(u)
    return u
  }

  async function entrarSemSenha() {
    const u = await api.entrarComPasskey(await usarPasskey(await api.opcoesEntrarPasskey()))
    setUsuario(u)
    return u
  }

  async function alterarNome(nome) {
    const u = await api.atualizarNome(usuario, nome)
    setUsuario(u)
    return u
  }

  function sair() {
    api.logout().catch(() => {})
    setUsuario(null)
  }

  return <AuthContext.Provider value={{ usuario, carregando, entrar, entrarSemSenha, sair, alterarNome }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
