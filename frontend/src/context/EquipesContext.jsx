import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as api from '../services/api'

// Lista pública de equipes (nome, modalidade, turma, semestre, líder), carregada uma vez e compartilhada
const EquipesContext = createContext({ equipes: [], carregando: true, erro: '', recarregar: async () => {}, equipe: () => undefined, nomeEquipe: () => undefined })

export function EquipesProvider({ children }) {
  const [equipes, setEquipes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    try {
      setEquipes(await api.listarEquipes())
      setErro('')
    } catch (err) {
      setErro(err.message)
      throw err
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { recarregar().catch(() => {}) }, [recarregar])

  const equipe = useCallback((id) => equipes.find((e) => e.id === id), [equipes])
  const nomeEquipe = useCallback((id) => equipes.find((e) => e.id === id)?.nome, [equipes])

  return <EquipesContext.Provider value={{ equipes, carregando, erro, recarregar, equipe, nomeEquipe }}>{children}</EquipesContext.Provider>
}

export const useEquipes = () => useContext(EquipesContext)
