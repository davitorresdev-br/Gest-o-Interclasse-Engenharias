// Senha de todos os usuários mockados: 123456
export const usuarios = [
  { id: 'u1', matricula: '2022101457', semestre: 5, nome: 'Davi Torres', email: 'davi.torres@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia de Software' },
  { id: 'u2', matricula: '2023102233', semestre: 3, nome: 'Marina Kaori', email: 'marina.kaori@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia da Computação' },
  { id: 'u3', matricula: '2021100918', semestre: 7, nome: 'Rafael Nunes', email: 'rafael.nunes@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia de Produção' },
  { id: 'u4', matricula: '2022101602', semestre: 5, nome: 'Beatriz Lemos', email: 'beatriz.lemos@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia da Computação' },
  { id: 'u5', matricula: '2024103310', semestre: 2, nome: 'Caio Brandão', email: 'caio.brandao@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia de Produção' },
  { id: 'u6', matricula: '2024203127', semestre: 1, nome: 'Larissa Prado', email: 'larissa.prado@senac.edu.br', senha: '123456', perfil: 'lider', turma: 'Engenharia de Software' },
  { id: 'u7', matricula: '2022101188', semestre: 5, nome: 'Ana Clara Souza', email: 'ana.souza@senac.edu.br', senha: '123456', perfil: 'membro', turma: 'Engenharia de Software' },
  // Membro comum que o Admin pode promover a Comitê
  { id: 'u8', matricula: '2024104455', semestre: 3, nome: 'Davi Assunção', email: 'membro.exemplo@example.com', senha: '123456', perfil: 'membro', turma: 'Engenharia de Software' },
  // Conta institucional que gerencia resultados e estatísticas
  { id: 'c1', matricula: null, nome: 'Comitê das Engenharias', email: 'comite@senac.edu.br', senha: '123456', perfil: 'comite', turma: null, semestre: null },
  // Administrador: única função é definir quem faz parte do Comitê
  { id: 'a1', matricula: null, nome: 'Administrador', email: 'admin@senac.edu.br', senha: '123456', perfil: 'admin', turma: null, semestre: null },
]
