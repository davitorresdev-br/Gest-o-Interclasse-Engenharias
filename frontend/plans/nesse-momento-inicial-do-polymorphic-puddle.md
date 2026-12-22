# Plano: só Futsal e Vôlei + conta "Comitê das Engenharias" gerenciando resultados e estatísticas

## Contexto
Fase de testes: o app deve mencionar apenas Futsal e Vôlei (ping-pong sai de telas, mocks e textos). Além disso, o Comitê precisa de um meio real de gerenciar resultados **e** estatísticas, usando como conta de exemplo "Comitê das Engenharias". Hoje o Comitê só lança placar; classificação e KPIs são mocks fixos que não reagem aos resultados.

## 1. Remover Ping-pong
- `src/data/constantes.js`: `MODALIDADES` só com `futsal` e `volei` (todas as abas/selects já derivam daqui: Tabs, Chaveamento, CriarEquipe, PainelComite, EstatisticasGerais).
- `src/data/equipes.js`: remover e9–e12. `src/data/membros.js`: remover membros dessas equipes. `src/data/partidas.js`: remover p11–p13. `src/data/estatisticas.js`: remover linhas de classificação e destaque de ping-pong (Samuel Arantes → substituir por jogador de futsal/vôlei).
- `src/data/regulamento.js`: regra "Modalidades" passa a citar só futsal e vôlei (fase de testes).
- Grep final por `pingpong|Ping-pong|ping-pong` em `src` e README para limpar resíduos.

## 2. Conta "Comitê das Engenharias"
- `src/data/usuarios.js`: usuário `c1` vira `nome: 'Comitê das Engenharias'`, e-mail `comite@senac.edu.br`, senha `123456`, perfil `comite`.
- Login: adicionar terceira opção "Comitê" no `SeletorPerfil` (só no login; `CriarConta` continua só Líder/Membro — prop `opcoes`/`incluirComite`). `api.login` já aceita comitê.

## 3. Gestão de resultados e estatísticas (Painel do Comitê)
Estatísticas passam a ser **calculadas a partir das partidas** em vez de fixas:
- Novo `src/services/calculos.js`: `calcularClassificacao(partidas, equipes)` (J/V/D/Pts — vitória 3 pts; empate 1 no futsal), `calcularKpis(partidas, equipes, membros)` (equipes, partidas encerradas/total, gols/pontos, participantes, cartões).
- Partidas ganham campo opcional `cartoes: { amarelos, vermelhos }` e `artilheiros: [{ membroId, quantidade }]`.
- `src/services/api.js`: `obterEstatisticas()` usa `calculos.js` sobre `partidasDb`; novas funções exclusivas do Comitê (checagem de perfil + 403, comentário "revalidar no Flask"):
  - `criarPartida(usuario, { modalidade, rodada, data, timeA, timeB })` — POST /api/partidas
  - `salvarResultado` estendido com cartões e artilheiros
  - `excluirPartida(usuario, id)` — DELETE /api/partidas/:id
  - `salvarDestaques(usuario, lista)` — PUT /api/estatisticas/destaques
- `src/pages/PainelComite.jsx` — abas passam a: **Grupos e Membros**, **Partidas e Resultados**, **Estatísticas**.
  - *Partidas e Resultados*: tabela de todas as partidas (filtro por modalidade, selo de status), botão "Nova partida" (form com selects de equipes da modalidade, rodada, data — só sábados, validação), e o formulário atual de lançar resultado ampliado com cartões amarelos/vermelhos e artilheiros por time (select de membro + quantidade). Ações: Salvar Resultado, Marcar como Ao Vivo, Excluir.
  - *Estatísticas*: prévia ao vivo dos KPIs e classificação (reutiliza `KpiCard`, `Tabela`) calculados das partidas, e editor dos "Destaques do campeonato" (top 5, gerado automaticamente pelos artilheiros com opção de reordenar/ajustar).
- `EstatisticasGerais`, `Chaveamento` e `EstatisticasLider` passam a consumir os dados calculados via `api`, então o que o Comitê lança reflete em todas as telas.
- Componentes reutilizados: `Card`, `Tabela`, `Tabs`, `Selo`, `Botao`, `CampoSelecao`, `CampoTexto`, `Aviso`, `KpiCard`, `RotaProtegida` (rota `/comite` já protegida).

## 4. README
Atualizar contas de teste ("Comitê das Engenharias — comite@senac.edu.br / 123456") e remover ping-pong.

## Verificação
- `pnpm exec vite build` e `oxlint -D no-undef` sem erros novos.
- Chromium headless (`--dump-dom`) em `/login`, `/estatisticas` para checar render e ausência de "Ping".
- Fluxo manual: entrar como Comitê → criar partida → lançar placar com cartões → ver classificação/KPIs mudarem em `/estatisticas`; entrar como líder e confirmar que não acessa `/comite`.
