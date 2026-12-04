---
id: TICKET-07
titulo: Introduzir ESLint + typescript-eslint
prioridade: Media
estimativa: M
status: todo
depende_de: []
---

### Objetivo

Adicionar lint automatizado ao projeto para travar a qualidade do código durante o resto da sprint (splits dos TICKET-05/06, novos utils dos TICKET-02/03) e evitar regressão futura.

### Contexto / Por que

O projeto não tem nenhum linter configurado hoje (`package.json` só tem scripts de build). Isso já permitiu acumular 285 usos de `any` em `src/` sem nenhum aviso. Introduzir ESLint agora, antes dos refactors grandes desta sprint, permite rodar `npm run lint` continuamente enquanto os outros tickets são executados.

### Arquivos a serem lidos

- `package.json`
- `tsconfig.json`

### Arquivos a serem criados

- `eslint.config.mjs` (flat config, compatível com ESLint 9+) com:
  - `@typescript-eslint/recommended` como base.
  - Globals do Foundry (`game`, `Hooks`, `ui`, `CONFIG`, `foundry`, `Actor`, `Item`, `ChatMessage`, `Dialog`, `$`) declarados como `readonly` para não gerar falso positivo de `no-undef`.
  - `@typescript-eslint/no-explicit-any` configurado como **warn** (não `error`) nesta etapa — o projeto tem 285 ocorrências hoje; travar como erro bloquearia o CI antes do TICKET-08 rodar. Vira candidato a subir para `error` só depois que a adoção de `strict` avançar.
  - Ignorar `dist/`, `node_modules/`, `release/`.

### Arquivos a serem modificados

- `package.json` — adicionar `devDependencies`: `eslint`, `typescript-eslint` (ou `@typescript-eslint/parser` + `@typescript-eslint/eslint-plugin`), e o script `"lint": "eslint src --ext .ts"`.

### Criterios de aceite

- `npm run lint` roda sem erros fatais de configuração (avisos de `no-explicit-any` são esperados e aceitáveis nesta etapa).
- Nenhum arquivo de `src/` é modificado neste ticket — só a configuração de lint entra.
- `npm run build` continua funcionando normalmente (lint não entra no pipeline de build ainda).

### Roteiro de desk check

Este ticket não tem impacto funcional em runtime (só tooling de desenvolvimento), então não requer desk check no Foundry. Validação é só via terminal:

1. Rodar `npm run lint` e confirmar que ele executa até o fim (mesmo com warnings).
2. Introduzir um erro óbvio de lint temporário (ex.: variável não usada) em um arquivo qualquer, confirmar que o ESLint acusa, e reverter.
