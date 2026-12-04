---
id: TICKET-01
titulo: Remover showDialog morto em dialog-utils.ts
prioridade: Alta
estimativa: P
status: todo
depende_de: []
---

### Objetivo

Remover a função `showDialog`, que não possui mais nenhum chamador no código, deixada para trás pela migração dos dialogs de actor para `openFormDialog`.

### Contexto / Por que

`src/sheets/actor/dialog-utils.ts:4` define `showDialog`, um wrapper fino sobre `openFormDialog`. Uma busca por `showDialog(` em todo `src/` não encontra nenhum chamador além da própria definição — é código morto que sobrou de um refactor anterior (EPIC 2 do `code_smells_sprint_v2.md`, já concluído).

### Arquivos a serem lidos

- `src/sheets/actor/dialog-utils.ts`

### Arquivos a serem modificados

- `src/sheets/actor/dialog-utils.ts` — remover a função `showDialog` (linhas 4-9) e o import de `openFormDialog` que fica órfão depois disso. Manter `readDialogRawValue` e `readDialogNumber`, que continuam em uso.

### Criterios de aceite

- `grep -rn "showDialog" src` não retorna nenhuma ocorrência.
- `npm run build:ts` compila sem erros (nenhum import quebrado).
- Nenhum outro comportamento do arquivo muda.

### Roteiro de desk check

1. Rodar `npm run build` e confirmar que não há erros de TypeScript.
2. Abrir a ficha de um actor `player` na mesa de teste e confirmar que os dialogs existentes (ex.: ajuste de atributo, configuração de skill) continuam abrindo e salvando normalmente — nenhum deles deveria usar `showDialog`, então o comportamento não deve mudar.
