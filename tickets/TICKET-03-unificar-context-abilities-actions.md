---
id: TICKET-03
titulo: Unificar builders de contexto de abilities e actions
prioridade: Media
estimativa: M
status: todo
depende_de: []
---

### Objetivo

Extrair um util comum para "filtrar itens do actor por tipo, ordenar por `sort`/nome, e mapear para uma lista leve de contexto", hoje duplicado (com pequenas variações) em `abilities/context.ts` e `actions/context.ts`.

### Contexto / Por que

- `src/sheets/player/abilities/context.ts` (66 linhas) filtra `context.actor.items` por `type === "ability"`, ordena por `sort` e depois nome (linhas 7-14), e mapeia para `{ id, name, img, cost, tags, description }` (linhas 16-34).
- `src/sheets/player/actions/context.ts` (111 linhas) faz o mesmo padrão de filtro + ordenação + mapeamento para outro conjunto de tipos de item.

A intenção comum é idêntica; o que muda é o tipo de item filtrado e o shape do objeto mapeado. Hoje qualquer ajuste na regra de ordenação (ex.: critério de desempate) precisa ser replicado manualmente nos dois arquivos.

### Arquivos a serem lidos

- `src/sheets/player/abilities/context.ts`
- `src/sheets/player/actions/context.ts`
- `src/sheets/player/item-summary.ts` (helpers `collectItemTags`, `getItemDescriptionText` já usados por ambos)

### Arquivos a serem criados

- `src/sheets/player/item-list.ts` — exportar:

```ts
sortActorItemsByType(actor: any, type: string): any[]
```

  (filtro por `item.type === type` + ordenação por `sort` e depois nome, extraído de `abilities/context.ts:7-14`).

### Arquivos a serem modificados

- `src/sheets/player/abilities/context.ts` — usar `sortActorItemsByType(context.actor, "ability")` no lugar do filtro/sort manual.
- `src/sheets/player/actions/context.ts` — usar o mesmo util para os tipos de item que ele processa.

### Criterios de aceite

- Ordenação de abilities e de actions na sheet do player continua idêntica à atual (mesmo critério de desempate por nome).
- Nenhuma mudança no shape dos objetos de contexto consumidos pelos templates HBS.
- `sortActorItemsByType` não assume nada específico de ability/action — só recebe o `type` como parâmetro.

### Roteiro de desk check

1. Em um actor `player` com várias abilities com `sort` manual (arrastar para reordenar na sheet), confirmar que a ordem exibida na aba de abilities continua igual antes/depois da mudança.
2. Repetir o mesmo teste de ordenação para a aba de actions.
3. Conferir que tags e descrição continuam aparecendo corretamente nos cards de ability e de action.
