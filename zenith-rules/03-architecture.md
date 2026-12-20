# Arquitetura, Repositórios e Escopo

## Repositórios (`Desktop\z`)
- `frontend-zenith`: React, TypeScript, Vite, Tailwind. `main` (`50924dd`) tem identidade, login JWT, RBAC, financeiro e `CourtScore`; `origin/feature/adjustments` (`23590ee`) tem telas JIFS, hospedagem, boletim e CSV.
- `api-zenith-clean`: Clean Architecture (TS, Express, PostgreSQL, Prisma). `origin/feature/adjustments` (`e5fa99a`) traz modalidades, grupos, chaveamento, retificação, fotos pós-encerramento, docs JIFS, `/hospedagens` e `GET /campeonatos/:id/boletim`.

## Regras técnicas
- Integrar em branch dedicada sem perder identidade da `main` nem quebrar contratos da API.
- Unificar operação de partida no `CourtScore` (sem fluxos paralelos).
- **API é a fonte oficial** de placar, classificação e permissões.
- **RBAC estrito:** `ADMIN`, `ORGANIZADOR` e `GESTOR_CLUBE` (bloqueio total de outro clube, inclusive por URL direta).
- **Modalidades:** Futsal, Vôlei, Handebol e Basquete integrados às regras atuais; Futebol estruturado de forma extensível sem quebrar contratos.
- **Separados deste painel web:** portal público sem login, app offline de quadra, app Wear OS de árbitro (não funciona em firmware fechado como MicroOS 10) e switcher de câmeras.