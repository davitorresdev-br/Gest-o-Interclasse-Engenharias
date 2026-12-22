// status: 'agendada' | 'ao vivo' | 'encerrada'
// cartoes: { amarelos, vermelhos } somados das duas equipes (usado apenas no futsal)
export const partidas = [
  { id: 'p1', modalidade: 'futsal', rodada: 1, data: '2027-03-06', timeA: 'e1', timeB: 'e3', placarA: 4, placarB: 2, status: 'encerrada', cartoes: { amarelos: 3, vermelhos: 0 } },
  { id: 'p2', modalidade: 'futsal', rodada: 1, data: '2027-03-06', timeA: 'e2', timeB: 'e4', placarA: 3, placarB: 3, status: 'encerrada', cartoes: { amarelos: 2, vermelhos: 1 } },
  { id: 'p3', modalidade: 'futsal', rodada: 2, data: '2027-03-13', timeA: 'e1', timeB: 'e2', placarA: 1, placarB: 2, status: 'encerrada', cartoes: { amarelos: 4, vermelhos: 0 } },
  { id: 'p4', modalidade: 'futsal', rodada: 2, data: '2027-03-13', timeA: 'e3', timeB: 'e4', placarA: 0, placarB: 2, status: 'encerrada', cartoes: { amarelos: 1, vermelhos: 0 } },
  { id: 'p5', modalidade: 'futsal', rodada: 3, data: '2027-03-20', timeA: 'e1', timeB: 'e4', placarA: 5, placarB: 1, status: 'encerrada', cartoes: { amarelos: 2, vermelhos: 1 } },
  { id: 'p6', modalidade: 'futsal', rodada: 3, data: '2027-03-20', timeA: 'e2', timeB: 'e3', placarA: 2, placarB: 1, status: 'ao vivo', cartoes: { amarelos: 1, vermelhos: 0 } },
  { id: 'p7', modalidade: 'futsal', rodada: 4, data: '2027-03-27', timeA: 'e3', timeB: 'e1', placarA: null, placarB: null, status: 'agendada', cartoes: { amarelos: 0, vermelhos: 0 } },
  { id: 'p8', modalidade: 'volei', rodada: 1, data: '2027-03-06', timeA: 'e5', timeB: 'e6', placarA: 2, placarB: 1, status: 'encerrada', cartoes: { amarelos: 0, vermelhos: 0 } },
  { id: 'p9', modalidade: 'volei', rodada: 1, data: '2027-03-06', timeA: 'e7', timeB: 'e8', placarA: 0, placarB: 2, status: 'encerrada', cartoes: { amarelos: 0, vermelhos: 0 } },
  { id: 'p10', modalidade: 'volei', rodada: 2, data: '2027-03-13', timeA: 'e5', timeB: 'e8', placarA: 1, placarB: 2, status: 'encerrada', cartoes: { amarelos: 0, vermelhos: 0 } },
  { id: 'p11', modalidade: 'volei', rodada: 2, data: '2027-03-13', timeA: 'e6', timeB: 'e7', placarA: 2, placarB: 0, status: 'encerrada', cartoes: { amarelos: 0, vermelhos: 0 } },
  { id: 'p12', modalidade: 'volei', rodada: 3, data: '2027-03-20', timeA: 'e5', timeB: 'e7', placarA: null, placarB: null, status: 'agendada', cartoes: { amarelos: 0, vermelhos: 0 } },
]
