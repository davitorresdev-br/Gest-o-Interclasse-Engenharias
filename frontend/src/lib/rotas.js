import { PERFIS, temPerfil } from '../data/constantes'

const INICIAL = { [PERFIS.ADMIN]: '/admin', [PERFIS.COMITE]: '/comite/partidas', [PERFIS.LIDER]: '/equipe', [PERFIS.MEMBRO]: '/jogos' }
export const rotaInicial = (usuario) => INICIAL[usuario?.perfil] ?? '/jogos'

/** Quem pode abrir cada página protegida (o servidor confere de novo em toda requisição) */
export const perfisDaRota = (caminho) =>
  caminho.startsWith('/comite') ? [PERFIS.COMITE] : caminho.startsWith('/admin') ? [PERFIS.ADMIN] : caminho === '/equipe' ? [PERFIS.LIDER] : null
export const podeAbrir = (usuario, caminho) => {
  const perfis = perfisDaRota(caminho)
  return !perfis || perfis.some((p) => temPerfil(usuario, p))
}

// A página Conta existe em todas as áreas: mantém as abas de onde a pessoa veio
let ultima = null
export function areaDoCaminho(caminho, usuario) {
  if (caminho.startsWith('/comite')) ultima = 'comite'
  else if (caminho.startsWith('/admin')) ultima = 'admin'
  else if (caminho !== '/conta') ultima = 'publico'
  const propria = usuario?.perfil === PERFIS.COMITE ? 'comite' : usuario?.perfil === PERFIS.ADMIN ? 'admin' : 'publico'
  const area = ultima ?? propria
  if (area === 'comite' && !temPerfil(usuario, PERFIS.COMITE)) return 'publico'
  if (area === 'admin' && !temPerfil(usuario, PERFIS.ADMIN)) return 'publico'
  return area
}
