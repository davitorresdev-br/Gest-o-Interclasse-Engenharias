# Back-end do Interclasse das Engenharias

API em **Flask + MongoDB** que atende o front (`../frontend`) em `/api`, mais um **servidor MCP** (`mcp_interclasse.py`) para o Claude consultar o campeonato com as regras já aplicadas.

## Rodar em desenvolvimento

```powershell
cd backend
uv sync                  # instala as dependências (uma vez)
uv run run.py            # API em http://localhost:5000
```

Em outro terminal: `cd frontend` e `pnpm dev` (ou `npm run dev`). O Vite já encaminha `/api` para a porta 5000.

Sem internet/banco? `MONGODB_URI=mongomock://` + `CARREGAR_DEMO=1` sobe um banco em memória com a demonstração.

## Configuração (`.env`)

Veja `.env.example`. O `.env` nunca vai para o Git.

| Variável | Uso |
|---|---|
| `MONGODB_URI` | Usuário `interclasse-app` (leitura e escrita só nos bancos do Interclasse) |
| `MONGODB_DB` | `interclasse_dev` (testes, com demonstração) ou `interclasse` (oficial) |
| `SECRET_KEY` | Assina o cookie de sessão |
| `FLASK_ENV_PRODUCAO` | `1` em produção: cookie só por HTTPS e código de senha não aparece na tela |

## Dados

```powershell
uv run seed.py demo            # carrega a demonstração (senha 123456) — recusa o banco oficial
uv run seed.py institucional   # cria comite@ e admin@ pedindo senhas fortes (use no banco oficial)
```

Coleções: `usuarios`, `equipes`, `membros`, `partidas`, `partidas_excluidas` (lixeira do "Desfazer", apagada sozinha em 24 h), `destaques`, `fotos`, `codigos_redefinicao`, `passkeys` (só a chave pública), `desafios` (uso único, apagados em 5 min).

## Rotas

| Rota | Quem pode |
|---|---|
| `POST /api/auth/login` · `/logout` · `GET /api/auth/me` | — |
| `POST /api/auth/cadastro` (só líder/membro) | público |
| `PATCH /api/usuarios/me` (só o nome) | logado |
| `POST /api/auth/redefinir-senha/solicitar` · `/confirmar` | público |
| `POST /api/auth/passkey/opcoes` · `/entrar` | público |
| `GET/POST /api/usuarios/me/passkeys` · `POST /opcoes` (pede a senha) · `DELETE /:id` | logado |
| `GET /api/equipes` · `GET /api/partidas` · `GET /api/estatisticas` | público |
| `POST /api/equipes` | líder |
| `GET /api/membros?equipeId=` · `GET /api/membros/conflito` · `POST /api/equipes/:id/membros` · `PATCH /api/membros/:id` · `PUT /api/membros/:id/foto` | líder da equipe ou Comitê |
| `GET /api/membros/:id/foto` · `GET /api/usuarios/me/equipes` | logado |
| `GET /api/estatisticas/equipe/:id` | líder da equipe ou Comitê |
| `GET /api/grupos` · `PUT /api/equipes/:id/lider` · `DELETE /api/equipes/:id/membros/:mid` · `DELETE /api/equipes/:id` | Comitê |
| `POST/PUT/PATCH/DELETE /api/partidas` · `POST /api/partidas/:id/restaurar` · `PUT /api/estatisticas/destaques` | Comitê |
| `GET /api/admin/contas` · `PUT /api/admin/contas/:id/comite` | Admin |

## Regras garantidas no servidor

- Matrícula em no máximo **uma equipe por modalidade** (também por índice único no banco).
- Líder com no máximo uma equipe por modalidade; nome da equipe = turma + semestre.
- Partidas só aos **sábados** e **nunca em novembro**; vôlei encerrado **sem empate**.
- Classificação: vitória 3, empate 1; desempate por pontos, vitórias e saldo.
- Promoção a líder exige conta; líder não pode ser removido; admin só mexe no Comitê.
- Excluir equipe (Comitê): sai com elenco, fotos e partidas agendadas; recusada se já tiver partida ao vivo/encerrada (exclua essas antes). As contas continuam.
- Líder ou membro pode **também** ser do Comitê (campo `comite: true` na conta, definido pelo Admin): mantém a equipe e ganha o Painel do Comitê.
- Excluir partida move para `partidas_excluidas`; restaurar é recusado se uma das equipes não existir mais. Salvar com status `agendada` limpa placar e cartões.
- Redefinição de senha: ainda não há envio de e-mail (`ENVIO_EMAIL_DISPONIVEL = False` em `app/__init__.py`). Em produção o código fica só no registro do servidor (`discloud_logs`), e a tela orienta a pessoa a procurar o Comitê.

## Segurança

Senhas com hash (scrypt), sessão em cookie `HttpOnly` + `SameSite=Lax`, requisições de escrita só em JSON (proteção CSRF), limite de tentativas de login, código de redefinição com validade de 15 min e 5 tentativas, troca de senha derruba sessões antigas e remove passkeys, passkeys presas ao endereço do site (`SITE_URL`) e com digital, rosto ou PIN obrigatório, fotos reprocessadas (redimensionadas e sem EXIF/GPS).

## Testes

```powershell
uv run pytest
```

60 testes: regras, permissões, fotos, servidor de produção, empacotamento e as ferramentas dos dois MCPs.

## MCP (somente leitura)

Ferramentas: `interclasse_resumo`, `interclasse_classificacao`, `interclasse_chaveamento`, `interclasse_partidas`, `interclasse_equipes`, `interclasse_elenco`, `interclasse_verificar_inscricao`, `interclasse_estatisticas_equipe`, `interclasse_auditoria`.

Usa o usuário `claude-leitura` (`INTERCLASSE_MONGODB_URI`) e o banco de `INTERCLASSE_DB`. Para apontar para o oficial, troque `INTERCLASSE_DB` para `interclasse` no registro do Claude Code.

## Publicar na Discloud

Um único app serve a API e o site (`servidor.py`, porta 8080, servidor gevent). A página pública recebe os placares na hora por `GET /api/ao-vivo` (Server-Sent Events); se a conexão cair, continua atualizando a cada 30 s.

1. `configurar_discloud.bat` — valida o token da API, cria `discloud.config` (subdomínio), `.env.producao` (banco oficial `interclasse`), a conta do Admin com senha forte e registra o MCP `discloud`.
2. Publicar: peça ao Claude ("publique o Interclasse na Discloud") ou rode `uv run empacotar.py` e envie `interclasse-discloud.zip` pelo painel.

MCP `discloud`: `discloud_conta`, `discloud_status`, `discloud_logs`, `discloud_reiniciar`, `discloud_iniciar`, `discloud_ajustar_ram`, `discloud_parar` (pede confirmação), `discloud_publicar` (pede confirmação), `discloud_verificar_site`.

Requisitos da Discloud para sites: plano Platinum ou superior, 512 MB de RAM, porta 8080 em 0.0.0.0 e o subdomínio (até 20 caracteres) criado antes no Dashboard (Domínios). O site fica em `https://SUBDOMINIO.discloud.dev`.

Token errado? `trocar_token_discloud.bat` troca só o token do MCP.

## Pendências

- Envio do código de redefinição por **e-mail** (hoje aparece na tela em desenvolvimento e no terminal do servidor).
- Estatísticas **por jogador** (gols/cartões individuais) precisam de lançamento por atleta no painel do Comitê.
- Avaliar trocar a regra `0.0.0.0/0` do Atlas pelos IPs de saída da Discloud.
