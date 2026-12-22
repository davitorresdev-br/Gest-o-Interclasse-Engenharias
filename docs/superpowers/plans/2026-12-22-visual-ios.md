# Interclasse: plano do visual iOS

> **Execução:** nesta sessão, tarefa por tarefa (superpowers:executing-plans). Marcar cada passo ao concluir.

**Objetivo:** corrigir os 16 problemas da revisão e levar ao site a navegação, o visual e as animações do protótipo aprovado.

**Arquitetura:** o Flask ganha a lixeira de partidas (coleção separada) e aceita voltar uma partida para agendada. No front, uma casca única (abas embaixo ou lateral) envolve páginas pequenas, montadas sobre um conjunto curto de componentes. Painéis usam `<dialog>` nativo.

**Tecnologias:** Flask + PyMongo, React 19, React Router 7, Tailwind 4. Nenhuma dependência nova.

**Projeto:** `docs/superpowers/specs/2026-12-22-visual-ios-design.md` · **Visual:** `prototipos/prototipo-ios.html`

## Restrições globais

- Sem dependência nova; chamadas ao servidor só em `frontend/src/services/api.js`.
- Textos de erro da API não mudam, exceto "Partidas e Resultados" → "Partidas" ao excluir equipe.
- Contraste mínimo de 4,5:1, campos com 16 px ou mais, alvos de toque com 44 px.
- Virada celular/computador em 820 px. Nenhuma rolagem lateral em 375 px.
- Testes só em banco em memória; nunca `interclasse`.
- Sem commit até o responsável pedir. Antes da tarefa 1, cópia de segurança em zip.

## Atenção na revisão

1. Restaurar uma partida cuja equipe foi excluída nesse intervalo: recusar com mensagem clara (tarefa 1).
2. Restaurar duas vezes, por toque duplo: a segunda responde 404 e não duplica (tarefa 1).
3. Sessão expirada com o painel de placar aberto: vai para o login e volta à página (tarefa 2).
4. Placar mudado por outra pessoa do Comitê com o painel aberto: o painel não perde o que foi digitado (tarefa 5).
5. Nome de equipe fora do padrão "curso · semestre": escudo e nome continuam legíveis (tarefa 2).

## Tarefa 1: servidor

**Arquivos:** `backend/app/rotas/partidas.py`, `rotas/contas.py`, `rotas/equipes.py`, `ao_vivo.py`, `db.py`, `tests/test_api.py`, `tests/test_ao_vivo.py`

**Produz:**
- `DELETE /api/partidas/<id>` → `{ok}`; move para `partidas_excluidas` com `excluidaEm`.
- `POST /api/partidas/<id>/restaurar` → partida pública; 404 "Partida não encontrada."; 409 "Uma das equipes desta partida não existe mais."
- `PUT /api/partidas/<id>` com `status: "agendada"` → placar `null`, cartões 0.
- `POST /api/auth/redefinir-senha/solicitar` → `{enviado, codigoSimulado, envioDisponivel: false}`.

- [x] Testes que falham: `test_excluir_e_restaurar_partida`, `test_restaurar_so_comite`, `test_restaurar_duas_vezes`, `test_restaurar_sem_equipe`, `test_voltar_partida_para_agendada`, `test_redefinicao_informa_envio`, `test_aviso_ao_restaurar`
- [x] Implementar; índice TTL de 24 h em `partidas_excluidas.excluidaEm`; `_GATILHOS` reconhece `/restaurar`
- [x] `uv run pytest` inteiro passa

## Tarefa 2: base visual, navegação e sessão

**Criar em `frontend/src/`:**
- `lib/anima.js`: `anima(el, quadros, ms, opcoes) → Promise`, `espera(ms)`, `reduzido()`, `recolher(el)`, `abrir(el)`
- `lib/equipe.js`: `partesDaEquipe(equipe) → { curso, semestre, tom }`, `dataLonga(iso)`, `porData(partidas)`
- `hooks/useDados.js`: `useDados(buscar, deps) → { dados, erro, carregando, recarregar, setDados }`
- `hooks/useAoVivo.js`: `useAoVivo(aoMudar) → conectado`
- `context/AvisosContext.jsx`: `useAvisos() → { avisar(texto, { rotulo, aoTocar }), confirmar({ titulo, texto, acao }) → Promise<boolean> }`
- `components/`: `Icone`, `Escudo`, `Segmentado`, `Painel`, `Passo`, `Lista` (`Lista`, `Linha`), `Estado` (`Carregando`, `Vazio`, `Falha`), `Casca`, `Cabecalho`, `LinhaJogo`

**Alterar:** `index.css`, `App.jsx`, `AuthContext.jsx` (`carregando`; consulta `/auth/me` sempre), `RotaProtegida.jsx` (espera a sessão), `Botao`, `CampoTexto`, `CampoSelecao`, `Aviso`, `api.js` (`restaurarPartida`)

- [x] Base e rotas novas, com redirecionamento dos endereços antigos
- [x] `npx vite build` sem erro; aba nova mantém o login; `/lider/cadastro`, `/membro/perfil` e `/acompanhar?aba=classificacao` levam ao lugar certo

## Tarefa 3: páginas públicas e de acesso

`pages/Jogos`, `Classificacao`, `Chaves`, `Regras`, `Login`, `CriarConta`, `RedefinirSenha`

- [x] Páginas conforme o documento; gol animado só quando o placar sobe
- [x] 375 e 1280 px sem rolagem lateral; servidor desligado mostra "Tentar novamente"

## Tarefa 4: Minha equipe e Conta

`pages/MinhaEquipe`, `Conta`; `FigurinhaMembro`

- [x] Elenco, Desempenho, adicionar membro, foto pelo toque, criar equipe
- [x] Matrícula duplicada mostra o texto exato da API; vôlei mostra sets e nenhum cartão

## Tarefa 5: Comitê e Admin

`pages/comite/Partidas`, `Equipes`, `Destaques`; `pages/Contas`

- [x] Lançar, começar, encerrar, corrigir, excluir e desfazer cada um
- [x] Equipes, destaques e contas em painéis, com confirmação do próprio site

## Tarefa 6: conferência

- [x] Remover componentes e páginas substituídos; nenhum import órfão; build limpo
- [x] Percorrer todos os perfis em 375 e 1280 px; `uv run pytest`
- [x] Atualizar `README` (backend e frontend) e `CLAUDE.md`
