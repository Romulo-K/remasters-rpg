---
id: TICKET-09
titulo: Introduzir testes unitarios para modulos puros de regra
prioridade: Baixa
estimativa: M
status: todo
depende_de: [TICKET-05]
---

### Objetivo

Adicionar `vitest` e cobrir com testes unitários os módulos de regra que são funções puras (sem depender da API global do Foundry), começando pelos módulos que saíram do split do TICKET-05.

### Contexto / Por que

O projeto não tem nenhum teste automatizado hoje — toda validação depende de desk check manual no Foundry. Isso é razoável para código que manipula sheets/DOM/hooks (difícil de testar sem o Foundry rodando), mas módulos como cálculo de custo de ability, normalização de bonus e avaliação de fórmula de dano são funções puras (`input` -> `output`, sem `Actor`/`Item` do Foundry) e podem ganhar cobertura rápida com um framework de teste leve, sem precisar de um servidor Foundry de verdade. Isso reduz a dependência de desk check manual para regressões nesses cálculos especificamente.

Depende do TICKET-05 para testar contra o `rules/` já modularizado, em vez de contra o `rules.ts` monolítico.

### Arquivos a serem lidos

- `src/abilities/rules/cost.ts`, `src/abilities/rules/normalize.ts` (pós TICKET-05)
- `src/abilities/normalizers.ts`
- `src/sheets/player/rolls/damage-eval.ts`

### Arquivos a serem criados

- `src/abilities/rules/cost.test.ts` — casos de `calculateAbilityCost` (custo base, com modifiers de categoria/característica, com enhancements).
- `src/abilities/normalizers.test.ts` — casos de `normalizeAttackBonusConfig`/`normalizeDamageBonusConfig` (array vazio, entradas malformadas, valores default).
- `src/sheets/player/rolls/damage-eval.test.ts` — casos de parsing/avaliação de fórmula de dano (fórmula simples, com múltiplos tipos de dano, com bonus).
- `vitest.config.ts` — config mínima apontando para `src/**/*.test.ts`.

### Arquivos a serem modificados

- `package.json` — adicionar `devDependency` `vitest` e o script `"test": "vitest run"`.

### Criterios de aceite

- `npm run test` roda e passa localmente.
- Os testes não dependem de `game`/`Hooks`/DOM do Foundry (só de dados puros passados como parâmetro).
- Cobertura mínima: pelo menos 3 casos por módulo testado (caminho feliz, caso vazio/default, caso de borda conhecido pela regra do sistema).

### Roteiro de desk check

Este ticket adiciona testes automatizados; não muda comportamento de runtime. Ainda assim, validar que os casos de teste escritos batem com o comportamento real observável no Foundry:

1. Reproduzir manualmente na mesa de teste 1-2 dos casos cobertos pelos testes de custo de ability (ex.: mesma combinação de categoria/característica/enhancement usada em um teste) e conferir que o custo mostrado na sheet bate com o valor esperado pelo teste.
2. Reproduzir um caso de fórmula de dano coberto pelos testes e conferir o resultado no chat card de dano.
