import { STATUS_PARTIDA } from '../data/constantes'

const encerradas = (partidas) => partidas.filter((p) => p.status === STATUS_PARTIDA.ENCERRADA)

/**
 * Classificação derivada das partidas encerradas.
 * Pontuação: vitória 3, empate 1 (empate só ocorre no futsal), derrota 0.
 * Desempate: pontos > vitórias > saldo.
 */
export function calcularClassificacao(partidas, equipes) {
  const tabela = Object.fromEntries(
    equipes.map((e) => [e.id, { equipeId: e.id, modalidade: e.modalidade, j: 0, v: 0, e: 0, d: 0, pro: 0, contra: 0, pts: 0 }]),
  )
  for (const p of encerradas(partidas)) {
    const a = tabela[p.timeA], b = tabela[p.timeB]
    if (!a || !b) continue
    a.j++; b.j++
    a.pro += p.placarA; a.contra += p.placarB
    b.pro += p.placarB; b.contra += p.placarA
    if (p.placarA > p.placarB) { a.v++; b.d++; a.pts += 3 }
    else if (p.placarB > p.placarA) { b.v++; a.d++; b.pts += 3 }
    else { a.e++; b.e++; a.pts++; b.pts++ }
  }
  return Object.values(tabela).sort((x, y) => y.pts - x.pts || y.v - x.v || y.pro - y.contra - (x.pro - x.contra))
}

export function calcularKpis(partidas, equipes, membros) {
  const fim = encerradas(partidas)
  const amarelos = partidas.reduce((s, p) => s + (p.cartoes?.amarelos ?? 0), 0)
  const vermelhos = partidas.reduce((s, p) => s + (p.cartoes?.vermelhos ?? 0), 0)
  const placares = fim.reduce((s, p) => s + p.placarA + p.placarB, 0)
  const atletas = new Set(membros.filter((m) => equipes.some((e) => e.id === m.equipeId)).map((m) => m.matricula)).size
  const modalidades = new Set(equipes.map((e) => e.modalidade)).size
  return [
    { id: 'equipes', rotulo: 'Equipes inscritas', valor: String(equipes.length), detalhe: `${modalidades} modalidades` },
    { id: 'partidas', rotulo: 'Partidas realizadas', valor: String(fim.length), total: String(partidas.length), detalhe: `${partidas.length ? Math.round((fim.length / partidas.length) * 100) : 0}% da tabela` },
    { id: 'gols', rotulo: 'Gols/sets', valor: String(placares), detalhe: fim.length ? `média de ${(placares / fim.length).toFixed(1).replace('.', ',')} por jogo` : 'sem jogos encerrados' },
    { id: 'participantes', rotulo: 'Participantes', valor: String(atletas), detalhe: 'atletas cadastrados' },
    { id: 'cartoes', rotulo: 'Cartões', valor: String(amarelos + vermelhos), detalhe: `${amarelos} amarelos · ${vermelhos} vermelhos` },
  ]
}
