# Interclasse das Engenharias — Frontend

React + Vite + Tailwind CSS v4 + react-router-dom. Dados mockados em `src/data`, camada de API em `src/services/api.js`.

## Executar
```bash
pnpm install
pnpm dev
```

## Acessos de teste (senha `123456`)
- Líder: `davi.torres@senac.edu.br` → `/lider/cadastro`
- Membro: `ana.souza@senac.edu.br` → `/membro/chaveamento`
- Comitê: `comite@senac.edu.br` → `/comite`
- Público: `/estatisticas` (sem login)

Para ver o bloqueio de duplicidade, cadastre no Futsal a matrícula `2023102186` (já está na equipe Eng. Computação · 3º Semestre).

## Integração com o Flask
- O Vite encaminha `/api` para `http://localhost:5000` (`vite.config.ts`).
- Troque o corpo das funções em `src/services/api.js` por `request('/rota', ...)`.
- As guardas de rota e checagens de perfil do frontend são só de navegação: **o backend deve validar sessão e permissões em todas as rotas**, especialmente na edição de placares (exclusiva do Comitê).
