// Fase de testes: apenas Futsal e Vôlei
export const MODALIDADES = [
  { id: 'futsal', nome: 'Futsal', unidade: 'Gols' },
  { id: 'volei', nome: 'Vôlei', unidade: 'Sets' },
]

// Apenas estas três turmas participam do Interclasse
export const TURMAS = ['Engenharia da Computação', 'Engenharia de Produção', 'Engenharia de Software']

export const PERFIS = { PUBLICO: 'publico', MEMBRO: 'membro', LIDER: 'lider', COMITE: 'comite', ADMIN: 'admin' }

// Líder ou membro pode também fazer parte do Comitê (usuario.comite = true, definido pelo Admin)
export const temPerfil = (usuario, perfil) => !!usuario && (usuario.perfil === perfil || (perfil === PERFIS.COMITE && usuario.comite === true))

export const STATUS_PARTIDA = { AGENDADA: 'agendada', AO_VIVO: 'ao vivo', ENCERRADA: 'encerrada' }

export const nomeModalidade = (id) => MODALIDADES.find((m) => m.id === id)?.nome ?? id

export const SEMESTRES = Array.from({ length: 10 }, (_, i) => i + 1)

const TURMA_CURTA = {
  'Engenharia da Computação': 'Eng. Computação',
  'Engenharia de Produção': 'Eng. Produção',
  'Engenharia de Software': 'Eng. Software',
}

// O nome da equipe é derivado da turma e do semestre informados no cadastro do líder
export const nomeEquipePorSemestre = (turma, semestre) => `${TURMA_CURTA[turma] ?? turma} · ${semestre}º Semestre`
