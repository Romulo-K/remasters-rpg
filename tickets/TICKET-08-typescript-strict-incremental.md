---
id: TICKET-08
titulo: Plano incremental para TypeScript strict mode
prioridade: Media
estimativa: G
status: todo
depende_de: [TICKET-05, TICKET-06, TICKET-07]
---

### Objetivo

Começar a reduzir os 285 usos de `any` em `src/` habilitando flags de `strict` do TypeScript de forma incremental, sem tentar ligar `"strict": true` de uma vez (o que provavelmente quebraria a build inteira).

### Contexto / Por que

`tsconfig.json` tem `"strict": false`. Isso deixou o código acumular `: any` (252 ocorrências) e `as any` (33 ocorrências) sem nenhum aviso do compilador, principalmente em pontos de integração com a API não tipada do Foundry (`Actor`, `Item`, `ChatMessage`, `game`, `Hooks`). Ligar `strict` de uma vez só geraria uma quantidade inviável de erros para revisar em um único ticket — por isso a estratégia é incremental.

Só deve começar depois do TICKET-05/06 (para não competir com os splits grandes de arquivo, que mudam muita superfície de código) e depois do TICKET-07 (ESLint já configurado para acompanhar `no-explicit-any`).

### Arquivos a serem lidos

- `tsconfig.json`
- Documentação de flags do TypeScript: `noImplicitAny`, `strictNullChecks`, `strict`

### Arquivos a serem criados

- `src/types/foundry.ts` — interfaces mínimas (não exaustivas) para as formas de `Actor`, `Item`, `ChatMessage` e o objeto de dados de sistema (`system.*`) realmente usadas pelo código do projeto. Não é para recriar os tipos oficiais do Foundry — só o suficiente para tirar os `any` mais óbvios em `documents/actor.ts`, `system.ts` e nos hooks de chat.

### Arquivos a serem modificados

- `tsconfig.json` — habilitar **apenas** `"noImplicitAny": true` nesta etapa (não o `strict` completo).
- Arquivos que passarem a dar erro de compilação com `noImplicitAny` ligado — tipar os parâmetros afetados usando os tipos de `src/types/foundry.ts` ou tipos locais, começando pelos módulos já modularizados nos TICKET-05/06 (menor superfície por arquivo).

### Criterios de aceite

- `noImplicitAny: true` habilitado em `tsconfig.json` e `npm run build:ts` compila sem erros.
- Redução visível na contagem de `: any` (`grep -rc ": any" src | ...`) em relação à baseline de 252.
- Documentar no próprio ticket (ao concluir) quantos `any` ainda restam e sugerir se vale abrir um TICKET-08b para a próxima flag (`strictNullChecks`).

### Roteiro de desk check

Este ticket é majoritariamente de tipagem estática (sem mudança de lógica em runtime), mas qualquer tipo errado pode mascarar um bug real. Fazer uma passada rápida cobrindo os fluxos mais tocados pelos arquivos re-tipados:

1. Abrir e editar uma ficha de `player` (atributos, skills, abilities, actions, inventário) e conferir que salva/recalcula normalmente.
2. Rolar um check, um ataque e um dano, e conferir os chat cards.
3. Rodar `npm run build` do zero (sem cache) para garantir que não há erro de tipo escondido.
