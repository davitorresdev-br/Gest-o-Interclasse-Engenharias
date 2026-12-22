# Interclasse das Engenharias

- `frontend/`: React 19 + Vite + Tailwind (gerado no Figma Make). Toda chamada ao servidor está em `frontend/src/services/api.js`; a lista de equipes vem de `src/context/EquipesContext.jsx`. Visual iOS: classes em `src/index.css`, abas em `components/Casca.jsx`, painéis em `components/Painel.jsx`; confirmações e avisos com `useAvisos()`, nunca `window.confirm`.
- `backend/`: Flask + PyMongo. Regras de negócio em `backend/app/regras.py` (compartilhadas com o MCP). Rotas em `backend/app/rotas/`.
- Rodar: `cd backend && uv run run.py` (porta 5000) e `cd frontend && pnpm dev` (proxy `/api` → 5000).
- Testes: `cd backend && uv run pytest` — rode sempre depois de mudar regras ou rotas.
- Banco: `interclasse_dev` para testes (demonstração, senha 123456); `interclasse` é o oficial — nunca carregar demo nele.
- MCP `interclasse` (somente leitura) está registrado no Claude Code: use-o para conferir dados depois de mudanças.
- Mensagens de erro da API são em português e o front exibe `mensagem` diretamente; mantenha o mesmo texto quando o front compara (ex.: duplicidade de matrícula).
