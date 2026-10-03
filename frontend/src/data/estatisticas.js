export const kpisGerais = [
  { id: 'equipes', rotulo: 'Equipes inscritas', valor: '24', detalhe: '3 turmas · 3 modalidades' },
  { id: 'partidas', rotulo: 'Partidas realizadas', valor: '36', total: '48', detalhe: '75% da fase de grupos' },
  { id: 'gols', rotulo: 'Gols/pontos', valor: '142', detalhe: 'média de 3,9 por jogo' },
  { id: 'participantes', rotulo: 'Participantes', valor: '168', detalhe: 'atletas cadastrados' },
  { id: 'cartoes', rotulo: 'Cartões', valor: '34', detalhe: '29 amarelos · 5 vermelhos' },
]

// Classificação por modalidade (4 equipes cada); a aba "Geral" mostra as 5 melhores campanhas
export const classificacao = [
  { equipeId: 'e1', modalidade: 'futsal', j: 6, v: 5, d: 1, pts: 15 },
  { equipeId: 'e2', modalidade: 'futsal', j: 6, v: 4, d: 1, pts: 13 },
  { equipeId: 'e4', modalidade: 'futsal', j: 6, v: 2, d: 3, pts: 7 },
  { equipeId: 'e3', modalidade: 'futsal', j: 6, v: 0, d: 6, pts: 0 },
  { equipeId: 'e8', modalidade: 'volei', j: 5, v: 5, d: 0, pts: 15 },
  { equipeId: 'e5', modalidade: 'volei', j: 5, v: 3, d: 2, pts: 9 },
  { equipeId: 'e6', modalidade: 'volei', j: 5, v: 2, d: 3, pts: 6 },
  { equipeId: 'e7', modalidade: 'volei', j: 5, v: 0, d: 5, pts: 0 },
  { equipeId: 'e9', modalidade: 'pingpong', j: 6, v: 4, d: 2, pts: 12 },
  { equipeId: 'e12', modalidade: 'pingpong', j: 6, v: 4, d: 2, pts: 12 },
  { equipeId: 'e10', modalidade: 'pingpong', j: 6, v: 3, d: 3, pts: 9 },
  { equipeId: 'e11', modalidade: 'pingpong', j: 6, v: 1, d: 5, pts: 3 },
]

export const destaques = [
  { nome: 'Ana Clara Souza', equipeId: 'e1', marca: '11 gols' },
  { nome: 'Olívia Sampaio', equipeId: 'e8', marca: '64 pontos' },
  { nome: 'Eduarda Pires', equipeId: 'e2', marca: '9 gols' },
  { nome: 'Samuel Arantes', equipeId: 'e9', marca: '18 sets' },
  { nome: 'Bruno Matsuda', equipeId: 'e1', marca: '7 gols' },
]

// Estatísticas privadas por equipe (visíveis apenas ao líder da equipe)
export const estatisticasEquipes = {
  e1: {
    kpis: { jogos: 6, vitorias: 5, derrotas: 1, golsPro: 21, golsContra: 9, amarelos: 4, vermelhos: 1 },
    historico: [
      { rodada: 1, adversarioId: 'e3', placar: '4 x 2', resultado: 'vitoria' },
      { rodada: 2, adversarioId: 'e2', placar: '1 x 2', resultado: 'derrota' },
      { rodada: 3, adversarioId: 'e4', placar: '5 x 1', resultado: 'vitoria' },
      { rodada: 4, adversarioId: 'e3', placar: '3 x 0', resultado: 'vitoria' },
      { rodada: 5, adversarioId: 'e2', placar: '4 x 3', resultado: 'vitoria' },
      { rodada: 6, adversarioId: 'e4', placar: '4 x 1', resultado: 'vitoria' },
    ],
    jogadores: [
      { nome: 'Ana Clara Souza', j: 6, gols: 11, ca: 0, cv: 0, aproveitamento: 92 },
      { nome: 'Bruno Matsuda', j: 6, gols: 7, ca: 1, cv: 0, aproveitamento: 81 },
      { nome: 'Davi Torres', j: 6, gols: 2, ca: 1, cv: 0, aproveitamento: 74 },
      { nome: 'Camila Ferraz', j: 5, gols: 1, ca: 2, cv: 0, aproveitamento: 66 },
      { nome: 'Diego Albuquerque', j: 4, gols: 0, ca: 0, cv: 1, aproveitamento: 58 },
    ],
  },
}
