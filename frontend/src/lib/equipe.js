const CURSO = {
  'Engenharia da Computação': ['Computação', 'var(--color-computacao)'],
  'Engenharia de Produção': ['Produção', 'var(--color-producao)'],
  'Engenharia de Software': ['Software', 'var(--color-software)'],
}

/** Separa curso e semestre para o nome nunca ser cortado. Sem equipe (ou turma desconhecida), usa o que houver. */
export function partesDaEquipe(equipe) {
  if (!equipe) return { curso: 'A definir', semestre: null, tom: '#5a6375' }
  const [curso, tom] = CURSO[equipe.turma] ?? [equipe.nome, 'var(--color-marinho)']
  return { curso, semestre: CURSO[equipe.turma] ? equipe.semestre : null, tom }
}

export const nomeCurto = (equipe) => {
  const { curso, semestre } = partesDaEquipe(equipe)
  return semestre ? `${curso} ${semestre}º` : curso
}

export const dataLonga = (iso) => {
  const t = new Date(`${iso}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** "14:30 · Quadra 1", dizendo o que falta quando o Comitê ainda não definiu */
export const agendaDoJogo = ({ hora, local }) => (hora || local ? `${hora || 'Horário a definir'} · ${local || 'Local a definir'}` : 'Horário e local a definir')

/** [[data, partidas]], na ordem em que as partidas chegam */
export const porData = (partidas) => Object.entries(partidas.reduce((o, p) => ((o[p.data] ??= []).push(p), o), {}))
const horaOuFim = (p) => p.hora || '99:99' // sem horário definido fica por último no dia
export const maisCedo = (l) => [...l].sort((a, b) => a.data.localeCompare(b.data) || horaOuFim(a).localeCompare(horaOuFim(b)) || a.rodada - b.rodada)
export const maisRecente = (l) => [...l].sort((a, b) => b.data.localeCompare(a.data) || b.rodada - a.rodada)
