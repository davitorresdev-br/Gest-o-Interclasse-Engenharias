import { useCallback, useEffect, useRef, useState } from 'react'

const INICIO = { dados: undefined, erro: '', carregando: true }

/** Busca dados e guarda o erro para a tela oferecer "Tentar novamente". Resposta atrasada é descartada. */
export default function useDados(buscar, deps = []) {
  const [estado, setEstado] = useState(INICIO)
  const vez = useRef(0)

  const recarregar = useCallback(async ({ silencioso = false } = {}) => {
    const minha = ++vez.current
    if (!silencioso) setEstado(INICIO)
    try {
      const dados = await buscar()
      if (minha === vez.current) setEstado({ dados, erro: '', carregando: false })
    } catch (err) {
      if (minha === vez.current) setEstado((e) => ({ ...e, erro: err.message, carregando: false }))
    }
  }, deps)

  useEffect(() => {
    recarregar()
    return () => { vez.current++ }
  }, [recarregar])

  const setDados = useCallback((mudar) => {
    vez.current++ // uma busca em andamento não pode desfazer esta mudança
    setEstado((e) => ({ dados: typeof mudar === 'function' ? mudar(e.dados) : mudar, erro: '', carregando: false }))
  }, [])

  return { ...estado, recarregar, setDados }
}
