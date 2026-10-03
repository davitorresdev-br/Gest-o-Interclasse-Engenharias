/**
 * Camada de API.
 * Hoje cada função resolve sobre os mocks de src/data; o endpoint real do Flask
 * já está indicado em cada uma. Para integrar, troque o corpo por `request(...)`.
 *
 * IMPORTANTE: toda checagem de permissão feita aqui é apenas conveniência de UI.
 * O backend Flask DEVE validar sessão/token e perfil em cada rota.
 */
import { usuarios as usuariosMock } from '../data/usuarios'
import { equipes } from '../data/equipes'
import { membros as membrosMock } from '../data/membros'
import { partidas as partidasMock } from '../data/partidas'
import { kpisGerais, classificacao, destaques, estatisticasEquipes } from '../data/estatisticas'
import { PERFIS, nomeEquipePorSemestre } from '../data/constantes'

const BASE_URL = '/api'
const LATENCIA = 450

// "Banco" em memória enquanto não há backend
let usuarios = [...usuariosMock]
let membrosDb = [...membrosMock]
const codigosRedefinicao = {}
let partidasDb = [...partidasMock]

const esperar = (valor) => new Promise((resolve) => setTimeout(() => resolve(valor), LATENCIA))
const falhar = (mensagem, codigo) =>
  new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error(mensagem), { codigo })), LATENCIA))

// Pronto para uso quando o Flask estiver no ar
export async function request(caminho, opcoes = {}) {
  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...opcoes,
  })
  if (!resposta.ok) throw new Error((await resposta.json().catch(() => ({}))).mensagem || 'Erro na requisição')
  return resposta.json()
}

const semSenha = ({ senha: _omitida, ...seguro }) => seguro
const normalizar = (email) => email.trim().toLowerCase()

/**
 * POST /api/auth/login  { email, senha, perfil }
 * O perfil escolhido na tela (líder ou membro) precisa bater com o da conta.
 * Contas do Comitê entram por qualquer uma das opções.
 */
export async function login(email, senha, perfil) {
  const usuario = usuarios.find((u) => u.email.toLowerCase() === normalizar(email) && u.senha === senha)
  if (!usuario) return falhar('E-mail ou senha inválidos.', 401)
  if (perfil && usuario.perfil !== PERFIS.COMITE && usuario.perfil !== perfil) {
    return falhar(`Esta conta é de ${usuario.perfil === PERFIS.LIDER ? 'líder' : 'membro'}. Selecione a opção correta acima.`, 403)
  }
  return esperar(semSenha(usuario))
}

// POST /api/auth/cadastro — só permite criar contas de líder ou membro (nunca Comitê)
export async function criarConta({ nome, email, matricula, turma, semestre, senha, perfil }) {
  if (![PERFIS.LIDER, PERFIS.MEMBRO].includes(perfil)) return falhar('Perfil inválido.', 400)
  if (usuarios.some((u) => u.email.toLowerCase() === normalizar(email))) {
    return falhar('Já existe uma conta com este e-mail.', 409)
  }
  const novo = { id: `u${Date.now()}`, nome: nome.trim(), email: normalizar(email), matricula: matricula.trim(), turma, semestre: Number(semestre), senha, perfil }
  usuarios = [...usuarios, novo]
  return esperar(semSenha(novo))
}

/**
 * POST /api/auth/redefinir-senha/solicitar  { email }
 * No backend real o código vai por e-mail; aqui ele é devolvido para simulação.
 * A resposta é a mesma exista ou não a conta, para não revelar e-mails cadastrados.
 */
export async function solicitarRedefinicao(email) {
  const existe = usuarios.some((u) => u.email.toLowerCase() === normalizar(email))
  const codigo = String(Math.floor(100000 + Math.random() * 900000))
  if (existe) codigosRedefinicao[normalizar(email)] = codigo
  return esperar({ enviado: true, codigoSimulado: existe ? codigo : null })
}

// POST /api/auth/redefinir-senha/confirmar  { email, codigo, novaSenha }
export async function redefinirSenha(email, codigo, novaSenha) {
  const chave = normalizar(email)
  if (!codigosRedefinicao[chave] || codigosRedefinicao[chave] !== codigo.trim()) {
    return falhar('Código inválido ou expirado.', 400)
  }
  delete codigosRedefinicao[chave]
  usuarios = usuarios.map((u) => (u.email.toLowerCase() === chave ? { ...u, senha: novaSenha } : u))
  return esperar({ ok: true })
}

/**
 * POST /api/equipes  { modalidade }
 * O líder cria a própria equipe; turma e semestre vêm da conta dele e definem o nome.
 * Regras: um líder tem no máximo uma equipe por modalidade, e o próprio líder
 * também não pode já estar em outra equipe daquela modalidade.
 * Obs.: o mock adiciona direto ao array importado para que todas as telas enxerguem a nova equipe.
 */
export async function criarEquipe(usuario, { modalidade }) {
  const nome = nomeEquipePorSemestre(usuario.turma, usuario.semestre)
  if (usuario?.perfil !== PERFIS.LIDER) return falhar('Somente líderes podem criar equipes.', 403)
  if (equipes.some((e) => e.liderId === usuario.id && e.modalidade === modalidade)) {
    return falhar('Você já lidera uma equipe nesta modalidade.', 409)
  }
  if (equipes.some((e) => e.modalidade === modalidade && e.nome.trim().toLowerCase() === nome.trim().toLowerCase())) {
    return falhar(`Já existe uma equipe ${nome} nesta modalidade.`, 409)
  }
  const matricula = usuario.matricula ?? membrosDb.find((m) => m.nome === usuario.nome)?.matricula ?? ''
  const emOutra = matricula && membrosDb.some((m) => m.matricula === matricula && equipes.find((e) => e.id === m.equipeId)?.modalidade === modalidade)
  if (emOutra) return falhar('Este membro já está cadastrado em uma equipe desta modalidade', 409)

  const equipe = { id: `e${Date.now()}`, semestre: usuario.semestre, nome, modalidade, turma: usuario.turma, liderId: usuario.id }
  equipes.push(equipe)
  membrosDb = [...membrosDb, { id: `m${Date.now()}`, nome: usuario.nome, matricula, email: usuario.email, foto: null, equipeId: equipe.id, funcao: 'lider' }]
  return esperar(equipe)
}

// GET /api/grupos
export async function listarGrupos() {
  const grupos = equipes.map((e) => {
    const lider = usuarios.find((u) => u.id === e.liderId)
    return {
      ...e,
      liderNome: lider?.nome,
      liderEmail: lider?.email,
      membros: membrosDb.filter((m) => m.equipeId === e.id),
    }
  })
  return esperar(grupos)
}

// GET /api/membros?equipeId=
export async function listarMembros(equipeId) {
  return esperar(membrosDb.filter((m) => m.equipeId === equipeId))
}

/**
 * Regra de negócio: uma matrícula não pode estar em DUAS EQUIPES DIFERENTES da
 * MESMA modalidade. Em modalidades distintas é permitido (ex.: futsal e vôlei).
 * Retorna a equipe conflitante ou null.
 */
export function encontrarConflitoModalidade(matricula, equipeId) {
  const equipeAlvo = equipes.find((e) => e.id === equipeId)
  if (!equipeAlvo || !matricula.trim()) return null
  const conflito = membrosDb.find((m) => {
    if (m.matricula !== matricula.trim() || m.equipeId === equipeId) return false
    const equipe = equipes.find((e) => e.id === m.equipeId)
    return equipe?.modalidade === equipeAlvo.modalidade
  })
  return conflito ? equipes.find((e) => e.id === conflito.equipeId) : null
}

// POST /api/equipes/:equipeId/membros
export async function cadastrarMembro(usuario, { equipeId, nome, matricula, foto }) {
  const equipe = equipes.find((e) => e.id === equipeId)
  if (!usuario || (usuario.perfil !== PERFIS.COMITE && equipe?.liderId !== usuario.id)) {
    return falhar('Você só pode cadastrar membros na sua própria equipe.', 403)
  }
  if (encontrarConflitoModalidade(matricula, equipeId)) {
    return falhar('Este membro já está cadastrado em uma equipe desta modalidade', 409)
  }
  if (membrosDb.some((m) => m.equipeId === equipeId && m.matricula === matricula.trim())) {
    return falhar('Esta matrícula já faz parte da sua equipe.', 409)
  }
  const novo = {
    id: `m${Date.now()}`,
    nome: nome.trim(),
    matricula: matricula.trim(),
    email: '',
    foto,
    equipeId,
    funcao: 'membro',
  }
  membrosDb = [...membrosDb, novo]
  return esperar(novo)
}

/**
 * PUT /api/membros/:id/foto
 * O líder pode trocar a foto de membros da própria equipe, inclusive a dele.
 * Quando é a foto do próprio líder, ela é replicada em todas as equipes que ele lidera.
 */
export async function atualizarFotoMembro(usuario, membroId, foto) {
  const membro = membrosDb.find((m) => m.id === membroId)
  const equipe = equipes.find((e) => e.id === membro?.equipeId)
  if (!membro || !usuario || (usuario.perfil !== PERFIS.COMITE && equipe?.liderId !== usuario.id)) {
    return falhar('Você só pode alterar fotos da sua própria equipe.', 403)
  }
  const ehOProprioLider = membro.funcao === 'lider' && equipe.liderId === usuario.id
  const idsEquipesDoLider = equipes.filter((e) => e.liderId === usuario.id).map((e) => e.id)
  membrosDb = membrosDb.map((m) => {
    const alvo = ehOProprioLider
      ? m.funcao === 'lider' && m.matricula === membro.matricula && idsEquipesDoLider.includes(m.equipeId)
      : m.id === membroId
    return alvo ? { ...m, foto } : m
  })
  return esperar(membrosDb.find((m) => m.id === membroId))
}

// GET /api/partidas?modalidade=
export async function listarPartidas(modalidade) {
  return esperar(modalidade ? partidasDb.filter((p) => p.modalidade === modalidade) : [...partidasDb])
}

// PUT /api/partidas/:id  — exclusivo do Comitê
export async function salvarResultado(usuario, partidaId, { placarA, placarB, status }) {
  if (usuario?.perfil !== PERFIS.COMITE) {
    return falhar('Somente o Comitê pode lançar ou editar resultados.', 403)
  }
  let atualizada = null
  partidasDb = partidasDb.map((p) => {
    if (p.id !== partidaId) return p
    atualizada = { ...p, placarA, placarB, status }
    return atualizada
  })
  return atualizada ? esperar(atualizada) : falhar('Partida não encontrada.', 404)
}

// GET /api/estatisticas  |  GET /api/estatisticas/equipe/:id
export async function obterEstatisticas(equipeId) {
  if (equipeId) return esperar(estatisticasEquipes[equipeId] ?? null)
  return esperar({ kpis: kpisGerais, classificacao, destaques })
}
