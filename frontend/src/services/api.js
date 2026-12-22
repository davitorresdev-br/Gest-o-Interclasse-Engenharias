/**
 * Camada de API: todas as funções chamam o backend Flask (pasta /backend).
 * As checagens de permissão e regras de negócio são feitas no servidor; o parâmetro
 * `usuario` foi mantido nas assinaturas só para não mudar as telas.
 */

const BASE_URL = '/api'

export async function request(caminho, opcoes = {}) {
  let resposta
  try {
    resposta = await fetch(`${BASE_URL}${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...opcoes,
    })
  } catch {
    throw Object.assign(new Error('Sem conexão com o servidor. Verifique sua internet e tente de novo.'), { codigo: 0 })
  }
  const corpo = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    if (resposta.status === 401 && !['/auth/login', '/auth/passkey/entrar'].includes(caminho)) window.dispatchEvent(new Event('interclasse:sessao-expirada'))
    throw Object.assign(new Error(corpo.mensagem || (resposta.status >= 500 ? 'O servidor não respondeu. Tente de novo em instantes.' : 'Não foi possível concluir. Tente de novo.')), { codigo: resposta.status })
  }
  return corpo
}

const enviar = (metodo, caminho, dados) => request(caminho, { method: metodo, body: JSON.stringify(dados ?? {}) })

// ------------------------------------------------------------------ contas

export const login = (email, senha) => enviar('POST', '/auth/login', { email, senha })
export const logout = () => enviar('POST', '/auth/logout')
export const usuarioAtual = () => request('/auth/me')
export const criarConta = (dados) => enviar('POST', '/auth/cadastro', dados)
export const atualizarNome = (_usuario, nome) => enviar('PATCH', '/usuarios/me', { nome })
export const solicitarRedefinicao = (email) => enviar('POST', '/auth/redefinir-senha/solicitar', { email })
export const redefinirSenha = (email, codigo, novaSenha) => enviar('POST', '/auth/redefinir-senha/confirmar', { email, codigo, novaSenha })

// Entrar sem senha (passkey): cada ação tem dois passos, pedir o desafio e devolver a resposta do aparelho
export const opcoesEntrarPasskey = () => enviar('POST', '/auth/passkey/opcoes')
export const entrarComPasskey = (credencial) => enviar('POST', '/auth/passkey/entrar', { credencial })
export const listarPasskeys = () => request('/usuarios/me/passkeys')
export const opcoesAtivarPasskey = (senha) => enviar('POST', '/usuarios/me/passkeys/opcoes', { senha })
export const ativarPasskey = (credencial, nome) => enviar('POST', '/usuarios/me/passkeys', { credencial, nome })
export const removerPasskey = (id) => request(`/usuarios/me/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' })

// ------------------------------------------------------------------ equipes e membros

export const listarEquipes = () => request('/equipes')
export const criarEquipe = (_usuario, { modalidade }) => enviar('POST', '/equipes', { modalidade })
export const listarGrupos = () => request('/grupos')
export const promoverLider = (_usuario, equipeId, membroId) => enviar('PUT', `/equipes/${equipeId}/lider`, { membroId })
export const excluirEquipe = (_usuario, equipeId) => request(`/equipes/${equipeId}`, { method: 'DELETE' })
export const removerMembro = (_usuario, equipeId, membroId) => request(`/equipes/${equipeId}/membros/${membroId}`, { method: 'DELETE' })
export const listarMembros = (equipeId) => request(`/membros?equipeId=${encodeURIComponent(equipeId)}`)

/**
 * Regra de negócio: uma matrícula não pode estar em DUAS EQUIPES DIFERENTES da MESMA modalidade.
 * Devolve a equipe conflitante ({ id, nome }) ou null. O servidor repete a checagem ao cadastrar.
 */
export async function encontrarConflitoModalidade(matricula, equipeId) {
  if (!matricula?.trim() || !equipeId) return null
  const r = await request(`/membros/conflito?equipeId=${encodeURIComponent(equipeId)}&matricula=${encodeURIComponent(matricula.trim())}`)
  return r.conflito
}

export const cadastrarMembro = (_usuario, { equipeId, nome, matricula, foto }) => enviar('POST', `/equipes/${equipeId}/membros`, { nome, matricula, foto })
export const corrigirMembro = (membroId, { nome, matricula }) => enviar('PATCH', `/membros/${membroId}`, { nome, matricula })
export const minhasEquipes = () => request('/usuarios/me/equipes')
export const atualizarFotoMembro = (_usuario, membroId, foto) => enviar('PUT', `/membros/${membroId}/foto`, { foto })

// ------------------------------------------------------------------ partidas e estatísticas

export const listarPartidas = (modalidade) => request(`/partidas${modalidade ? `?modalidade=${modalidade}` : ''}`)
export const criarPartida = (_usuario, dados) => enviar('POST', '/partidas', dados)
export const salvarResultado = (_usuario, partidaId, dados) => enviar('PUT', `/partidas/${partidaId}`, dados)
export const mudarAgenda = (partidaId, { hora, local }) => enviar('PATCH', `/partidas/${partidaId}`, { hora, local })
export const excluirPartida = (_usuario, partidaId) => request(`/partidas/${partidaId}`, { method: 'DELETE' })
export const restaurarPartida = (partidaId) => enviar('POST', `/partidas/${partidaId}/restaurar`)
export const salvarDestaques = (_usuario, lista) => enviar('PUT', '/estatisticas/destaques', { destaques: lista })
export const obterEstatisticas = (equipeId) => request(equipeId ? `/estatisticas/equipe/${equipeId}` : '/estatisticas')

// ------------------------------------------------------------------ administração

export const listarContasComite = () => request('/admin/contas')
export const definirComite = (_usuario, contaId, comite) => enviar('PUT', `/admin/contas/${contaId}/comite`, { comite })
