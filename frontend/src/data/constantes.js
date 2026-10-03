export const MODALIDADES = [
  { id: 'futsal', nome: 'Futsal', unidade: 'Gols' },
  { id: 'volei', nome: 'Vôlei', unidade: 'Pontos' },
  { id: 'pingpong', nome: 'Ping-pong', unidade: 'Pontos' },
]

// Apenas estas três turmas participam do Interclasse
export const TURMAS = ['Engenharia da Computação', 'Engenharia de Produção', 'Engenharia de Software']

export const PERFIS = { PUBLICO: 'publico', MEMBRO: 'membro', LIDER: 'lider', COMITE: 'comite' }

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
