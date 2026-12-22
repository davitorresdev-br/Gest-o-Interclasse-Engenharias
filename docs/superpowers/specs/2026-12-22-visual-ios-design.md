# Interclasse: correções e visual iOS

Data: 22/12/2026 · Situação: aprovado e implementado

Visual de referência, já aprovado: `prototipos/prototipo-ios.html` (cores, componentes e animações). Em dúvida de aparência, vale o protótipo.

## Intenção

O site foi desenhado para computador, mas quem acompanha os jogos e quem lança placar está com o celular na mão. O objetivo é corrigir os erros encontrados na revisão e dar ao site a navegação e a aparência de um app de iPhone, sem perder a identidade das Engenharias.

**Dá certo quando:**
- um estudante abre o site no celular e vê o placar ao vivo sem tocar em nada;
- alguém do Comitê lança um placar com uma mão, na beira da quadra;
- nenhuma tela vaza para o lado em 375 px de largura.

**Não pode acontecer:** perder dados, quebrar links já compartilhados ou piorar o uso no computador.

## Abordagens

| Caminho | A favor | Contra |
|---|---|---|
| **A. Refazer os componentes e a navegação do próprio site (escolhida)** | Mantém React e Tailwind, sem dependência nova; igual ao protótipo aprovado | Todas as telas precisam ser revistas |
| B. Adotar uma biblioteca com cara de iOS (Ionic, Konsta) | Componentes prontos | Aparência genérica, peso extra e conflito com o que já existe |
| C. Trocar só cores e cantos | Rápido | Não resolve navegação, tabelas nem telas quebradas no celular |

A foi a direção apresentada na revisão e aprovada com o protótipo.

## Navegação

Barra de abas embaixo até 820 px; a partir daí, a mesma lista na lateral.

| Quem | Abas |
|---|---|
| Visitante | Jogos · Classificação · Chaves · Regras · Conta (entrar ou criar conta) |
| Membro | Jogos · Classificação · Chaves · Regras · Conta |
| Líder | Jogos · Classificação · Chaves · Minha equipe · Conta (Regras fica dentro de Conta) |
| Comitê | Partidas · Equipes · Destaques · Conta |
| Admin | Contas · Conta |

- Entrar abre: Jogos para membro, Minha equipe para líder, Partidas para a conta do Comitê, Contas para o Admin. Se a pessoa tentou abrir uma página protegida, volta para ela.
- Líder ou membro que também é do Comitê entra na própria área e troca para o Comitê, e de volta, em Conta.
- Em Conta, Comitê e Admin têm "Ver páginas públicas".
- Endereços novos: `/jogos`, `/classificacao`, `/chaves`, `/regras`, `/conta`, `/equipe`, `/comite/partidas`, `/comite/equipes`, `/comite/destaques`, `/admin`.
- Os endereços antigos (`/acompanhar` com `?aba=`, `/estatisticas`, `/membro/*`, `/lider/*`, `/comite`) redirecionam para os novos.

## Correções

| # | Problema | Resultado esperado |
|---|---|---|
| 1 | "Esqueci a senha" promete um e-mail que nunca sai | Sem envio configurado, a tela diz isso, orienta a procurar o Comitê e oferece "Já tenho o código". O código continua no registro do servidor. Em desenvolvimento, segue aparecendo na tela |
| 2 | Aba nova pede login de novo | O site consulta a sessão ao abrir e só decide redirecionar depois da resposta |
| 3 | Resultados, Admin e estatísticas do líder vazam no celular | Nenhuma tela com rolagem lateral em 375 px |
| 4 | Botão de foto dos membros invisível no toque | Tocar na figurinha abre as opções da foto |
| 5 | Excluir partida não confirma que deu certo | Aviso "Partida excluída" com Desfazer |
| 6 | Classificação sem empates | Colunas J, V, E, D, SG e P; no vôlei, sem E |
| 7 | "Desempenho por jogador" sempre vazio | Bloco removido, pois o dado não é registrado |
| 8 | Login recusa quem escolhe o perfil errado | Só e-mail e senha. O servidor já aceita login sem perfil |
| 9 | "Classificação geral" mistura modalidades | Só Futsal e Vôlei |
| 10 | Líder só vê estatísticas da primeira equipe | Escolha entre as equipes que lidera |
| 11 | Vôlei aparece com "Gols pró" e cartões | "Sets pró" e "Sets contra", sem cartões |
| 12 | Cartões da partida inteira parecem ser só da equipe | Rótulo "Cartões nos jogos da equipe" |
| 13 | Falha do servidor deixa telas carregando para sempre | Mensagem com "Tentar novamente" em toda tela que busca dados |
| 14 | Textos com contraste baixo | Todo texto com pelo menos 4,5:1 |
| 15 | Campos com letra de 14 px, que fazem o iPhone dar zoom | Campos com 16 px ou mais |
| 16 | Regulamento só para quem tem conta | Aberto a todos, sem o selo "Acesso ilimitado liberado" |

## Telas

- **Jogos:** como no protótipo. Mantém a atualização em tempo real que já existe; se a conexão cair, mostra a hora da última atualização.
- **Classificação:** Futsal ou Vôlei, tabela que cabe em 375 px, critérios de desempate no rodapé, destaques e números do campeonato abaixo.
- **Chaves:** semifinais com a legenda "Se a fase de grupos terminasse hoje". O simulador continua, dentro de um painel.
- **Minha equipe:** Futsal ou Vôlei e, dentro, Elenco ou Desempenho. O álbum de figurinhas é mantido. "Adicionar membro" abre um painel, com a mesma checagem de matrícula duplicada. Sem equipe na modalidade, aparece "Criar equipe".
- **Partidas (Comitê):** como no protótipo. O botão + abre "Agendar partida", com as regras atuais: só sábados e nunca em novembro.
- **Equipes (Comitê):** lista com filtro por modalidade e turma. Tocar numa equipe abre o elenco num painel, com tornar líder, remover e excluir equipe.
- **Destaques (Comitê):** até 5 atletas, com reordenar, remover e publicar. A prévia da classificação sai, porque já existe na página pública.
- **Contas (Admin):** lista com busca e filtro; tocar numa conta mostra adicionar ou remover do Comitê.
- **Conta:** nome editável, demais dados só para leitura, atalhos e sair.
- **Entrar, criar conta e redefinir senha:** mesmo visual, com opção de mostrar a senha.

## Visual e movimento

- Cores, raios, textos e escudo da turma saem do protótipo. O semestre fica no escudo. Computação é azul, Produção é marrom e Software é verde.
- Transparência só nas barras. Um único cartão escuro por tela, o do jogo ao vivo.
- Confirmações usam o painel do site, nunca a janela do navegador.
- Animações: as quatro aprovadas (gol, marcação deslizante, troca de abas, linhas que recolhem) e a figurinha que "cola" ao receber foto. Todas desligam com "Reduzir movimento".
- Fonte do sistema no iPhone; Inter nos demais, como hoje.

## Mudanças no servidor

Só o necessário para o "Desfazer" e para o aviso de senha:

1. **Excluir partida** move o registro para uma coleção separada, `partidas_excluidas`, apagada sozinha depois de 24 horas. Assim, classificação, site e MCP continuam lendo só `partidas`.
2. **Restaurar partida:** `POST /api/partidas/<id>/restaurar`, só para o Comitê. Recusa se uma das equipes não existir mais. Também precisa disparar o aviso de tempo real, que hoje não reconhece esse formato de endereço.
3. **Voltar partida para agendada:** hoje o servidor exige placar em qualquer situação. Com a situação "agendada", passa a limpar placar e cartões.
4. **Solicitar código de senha** passa a responder também se há envio de e-mail, sem revelar se a conta existe.

Desfazer um placar regrava os valores anteriores e não pede rota nova. Equipes, membros e contas não ganham "Desfazer"; continuam com confirmação.

## Limites

- Regras de negócio, permissões e textos de erro não mudam. A única exceção é o aviso ao excluir equipe, que cita a aba "Partidas e Resultados" e passa a citar "Partidas". O texto de matrícula duplicada precisa continuar idêntico, porque o site o compara.
- Nenhuma dependência nova. Toda chamada continua em `frontend/src/services/api.js`.
- Testes e demonstração usam banco em memória ou `interclasse_dev`, nunca `interclasse`.
- Publicar na Discloud não faz parte deste trabalho.

## Fora deste trabalho

- Envio real de e-mail.
- Modo escuro.
- Gols por jogador.
- Horário e local dos jogos: ideia levantada na revisão, sem resposta até agora.

## Como conferir

- `uv run pytest`: os 54 testes atuais e os novos, para restaurar partida, permissões, voltar para agendada e resposta da senha.
- Todas as telas, em cada perfil, em 375 px e 1280 px: sem rolagem lateral e sem erro inesperado no console (a consulta de sessão de um visitante responde 401, e isso é esperado).
- Fluxos completos: lançar placar e ver no público; excluir e desfazer; login em aba nova; servidor desligado; links antigos.
- Teste final em um celular de verdade, feito por quem mantém o site.

## Ordem

1. Servidor e testes.
2. Base visual, navegação e sessão.
3. Páginas públicas e de acesso.
4. Minha equipe e Conta.
5. Comitê e Admin.
6. Conferência geral, limpeza do que sobrou e atualização do `README` e do `CLAUDE.md`.
