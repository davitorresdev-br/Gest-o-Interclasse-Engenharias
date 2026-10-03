// Equipes são criadas pelo líder escolhendo a modalidade; turma, semestre e nome vêm da conta dele.
import { nomeEquipePorSemestre } from './constantes'

export const equipes = [
  { id: 'e1', semestre: 5, modalidade: 'futsal', turma: 'Engenharia de Software', liderId: 'u1' },
  { id: 'e2', semestre: 3, modalidade: 'futsal', turma: 'Engenharia da Computação', liderId: 'u2' },
  { id: 'e3', semestre: 7, modalidade: 'futsal', turma: 'Engenharia de Produção', liderId: 'u3' },
  { id: 'e4', semestre: 5, modalidade: 'futsal', turma: 'Engenharia da Computação', liderId: 'u4' },
  { id: 'e5', semestre: 5, modalidade: 'volei', turma: 'Engenharia de Software', liderId: 'u1' },
  { id: 'e6', semestre: 2, modalidade: 'volei', turma: 'Engenharia de Produção', liderId: 'u5' },
  { id: 'e7', semestre: 3, modalidade: 'volei', turma: 'Engenharia da Computação', liderId: 'u2' },
  { id: 'e8', semestre: 1, modalidade: 'volei', turma: 'Engenharia de Software', liderId: 'u6' },
  { id: 'e9', semestre: 5, modalidade: 'pingpong', turma: 'Engenharia de Software', liderId: 'u1' },
  { id: 'e10', semestre: 5, modalidade: 'pingpong', turma: 'Engenharia da Computação', liderId: 'u4' },
  { id: 'e11', semestre: 7, modalidade: 'pingpong', turma: 'Engenharia de Produção', liderId: 'u3' },
  { id: 'e12', semestre: 2, modalidade: 'pingpong', turma: 'Engenharia de Produção', liderId: 'u5' },
].map((e) => ({ ...e, nome: nomeEquipePorSemestre(e.turma, e.semestre) }))
