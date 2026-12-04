# Sprint 03 — Débito técnico remanescente

## Status das sprints anteriores

- `CODE_SMELLS_SPRINT.MD` (Sprint 01) e `code_smells_sprint_v2.md` (Sprint 02) — **concluídas**. Todo o backlog de ambas já foi implementado (confirmado via `git log` e leitura do código atual): normalização de tags/bonus centralizada, dialogs padronizados em `openFormDialog`, `data-action` router + split de `actor/listeners.ts`, chat cards com hooks reutilizáveis, split de `item/context.ts`, mixins de botão de ação/perigo adotados em 7 módulos SCSS.

## Objetivo desta sprint

Atacar o débito técnico que sobrou após as duas sprints anteriores — hotspots de tamanho, duplicação residual e, pela primeira vez, uma base de qualidade (lint + tipagem incremental + testes) que nunca existiu no projeto.

**Fora de escopo**: nenhuma mudança de comportamento visível ao jogador. Todos os tickets são refactor interno ou tooling de desenvolvimento.

## Backlog

| # | Ticket | Prioridade | Estimativa | Depende de |
|---|---|---|---|---|
| 1 | [TICKET-01](./TICKET-01-remover-showdialog-morto.md) — Remover `showDialog` morto | Alta | P | — |
| 2 | [TICKET-02](./TICKET-02-generico-bonus-listeners.md) — Helper genérico de bonus listeners | Alta | P | — |
| 3 | [TICKET-07](./TICKET-07-introduzir-eslint.md) — Introduzir ESLint | Media | M | — |
| 4 | [TICKET-05](./TICKET-05-modularizar-abilities-rules.md) — Modularizar `abilities/rules.ts` | Alta | G | — |
| 5 | [TICKET-06](./TICKET-06-modularizar-abilities-chat.md) — Modularizar `abilities/chat.ts` | Alta | M | — |
| 6 | [TICKET-03](./TICKET-03-unificar-context-abilities-actions.md) — Unificar context builders de abilities/actions | Media | M | — |
| 7 | [TICKET-04](./TICKET-04-consolidar-scss-chat-cards.md) — Consolidar SCSS de chat cards | Media | M | — |
| 8 | [TICKET-08](./TICKET-08-typescript-strict-incremental.md) — TypeScript strict incremental (`noImplicitAny`) | Media | G | TICKET-05, TICKET-06, TICKET-07 |
| 9 | [TICKET-09](./TICKET-09-testes-unitarios-modulos-de-regra.md) — Testes unitários (vitest) para módulos de regra | Baixa | M | TICKET-05 |

## Ordem recomendada de execução

1. **TICKET-01, TICKET-02** — quick wins sem dependência, servem de aquecimento e já reduzem duplicação óbvia.
2. **TICKET-07** — ESLint entra cedo para já acompanhar o resto da sprint (os refactors seguintes não devem introduzir lint debt novo).
3. **TICKET-05, TICKET-06** — os dois maiores hotspots de LoC do projeto (`rules.ts` 694 linhas, `abilities/chat.ts` 416 linhas). Fazer antes dos itens de duplicação/SCSS porque tocam em muito código e é melhor não competir com outras mudanças em paralelo.
4. **TICKET-03, TICKET-04** — duplicação estrutural (context builders) e consolidação de SCSS de chat, independentes entre si e dos itens acima.
5. **TICKET-08** — strict mode incremental, só depois dos splits grandes (05/06) para não re-tipar código que ainda vai ser movido, e depois do ESLint (07) já configurado.
6. **TICKET-09** — testes unitários, cobrindo prioritariamente os módulos que saíram do split do TICKET-05.

## Definition of Done (por ticket)

- `npm run build` sem erros.
- Onde aplicável, `npm run lint` sem erros novos (a partir do TICKET-07).
- Roteiro de desk check do ticket executado manualmente na mesa de teste (`scripts/deskcheck.sh --ticket <NN>`) sem regressão visual ou funcional.
- Frontmatter do ticket atualizado para `status: done`.

## Riscos

- TICKET-05 e TICKET-06 têm o maior raio de impacto (muitos imports espalhados) — mitigado mantendo `rules.ts` e `chat.ts` como barrels/orquestradores que preservam a API pública atual.
- TICKET-08 é o item com maior chance de gerar um volume grande de pequenos ajustes de tipo — por isso está sequenciado por último entre os refactors de código e estimado como G (grande) mesmo sendo "só tipagem".
