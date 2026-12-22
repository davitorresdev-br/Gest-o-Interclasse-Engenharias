// KPIs e classificação são calculados a partir das partidas (src/services/calculos.js).
// Os destaques são curados pelo Comitê das Engenharias no painel.
export const destaques = [
  { nome: 'Ana Clara Souza', equipeId: 'e1', marca: '11 gols' },
  { nome: 'Mateus Carvalhal', equipeId: 'e8', marca: '64 pontos' },
  { nome: 'Eduarda Pires', equipeId: 'e2', marca: '9 gols' },
  { nome: 'Rebeca Fontana', equipeId: 'e5', marca: '41 pontos' },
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
