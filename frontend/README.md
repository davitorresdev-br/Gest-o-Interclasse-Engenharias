# Interclasse das Engenharias — Frontend

React + Vite + Tailwind CSS v4 + react-router-dom. Os dados vêm da API Flask em `../backend` (camada em `src/services/api.js`). Em `src/data` ficam só as constantes e o regulamento.

## Executar
```bash
# terminal 1 — API
cd ../backend && uv run run.py
# terminal 2 — front
pnpm install
pnpm dev
```

## Acessos de teste (banco `interclasse_dev`, senha `123456`)
O login pede só e-mail e senha; o site abre a área de cada conta.
- Sem conta: `/jogos`, `/classificacao`, `/chaves`, `/regras`
- Líder: `davi.torres@senac.edu.br` → `/equipe` (elenco, fotos e desempenho)
- Membro: `ana.souza@senac.edu.br` → `/jogos`
- Comitê das Engenharias: `comite@senac.edu.br` → `/comite/partidas`, `/comite/equipes` e `/comite/destaques`
- Admin: `admin@senac.edu.br` → `/admin` (só define quem é do Comitê)

Quem é líder ou membro e também do Comitê troca de área em **Conta**. Os endereços antigos (`/acompanhar`, `/lider/*`, `/membro/*`, `/comite`) redirecionam em `App.jsx`.

## Como o visual funciona
Referência aprovada: `../prototipos/prototipo-ios.html`.
- Cores e classes em `src/index.css`. Celular até 820 px (abas embaixo); acima disso, barra lateral. Em Tailwind, use o prefixo `lateral:`.
- `components/Casca.jsx` monta as abas de cada perfil; `components/Painel.jsx` é o painel que sobe (sobre `<dialog>`).
- `useAvisos()` traz `avisar`, `confirmar` e `escolher`: não use `window.confirm`.
- `hooks/useDados.js` busca dados e guarda o erro; `components/Estado.jsx` mostra carregando, vazio e "Tentar novamente".
- Animações passam por `lib/anima.js`, que respeita "Reduzir movimento".

### Cargos
| Cargo | Como é definido |
|---|---|
| Membro | Ao criar a conta |
| Líder | Ao criar a conta; se sair, o Comitê promove outro membro do elenco |
| Comitê | Definido pelo Admin; a pessoa continua líder ou membro |
| Admin | Somente direto no banco |

Modalidades na fase de testes: **Futsal** e **Vôlei**.

Para ver o bloqueio de duplicidade, cadastre no Futsal a matrícula `2023102186` (já está na equipe Eng. Computação · 3º Semestre).

## Integração com o Flask
- O Vite encaminha `/api` para `http://localhost:5000` (`vite.config.ts`).
- Sessão por cookie `HttpOnly` emitido pelo backend; o `AuthContext` confere a sessão com `GET /api/auth/me` ao abrir o site.
- As guardas de rota do front são só de navegação: o backend valida sessão e permissões em todas as rotas (veja `../backend/README.md`).
