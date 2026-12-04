---
id: TICKET-05
titulo: Modularizar src/abilities/rules.ts
prioridade: Alta
estimativa: G
status: todo
depende_de: []
---

### Objetivo

Dividir `src/abilities/rules.ts` (694 linhas, maior arquivo do projeto) em módulos por responsabilidade, mantendo `rules.ts` como barrel de re-export para não obrigar a atualizar todos os pontos de import de uma vez.

### Contexto / Por que

`rules.ts` hoje mistura, em ordem:

- **Tipos** (linhas 4-116): `CostRule`, `AbilityCategoryRule`, `AbilityCharacteristicRule`, `AbilityData`, etc.
- **Tabela de dados de regra** (linhas 117-340): a constante `ABILITY_RULES` com categorias/características/enhancements/casting time/casting cost.
- **Lookups sobre a tabela** (linhas 341-395): `resolveCost`, `getAbilityCategoryRule`, `getAbilityCharacteristicRule`, `getAbilityEnhancementRule`, `getAbilityCastingTimeRule`, `getAbilityCastingCostRule`.
- **Normalização/sanitização** (linhas 397-555): `normalizeAbilityData`, `sanitizeAbilityData`, `collectAbilityModifiers`, `getCategoryLimit`, `getCharacteristicLimit`.
- **Cálculo de custo** (linhas 556-603): `calculateAbilityCost`.
- **Labels/descrições/opções para UI** (linhas 604-694): `buildAbilityOptions`, `getCategoryTag/Label/Tooltip`, `listCategoryTags`, `describeEnhancement`, `describeCharacteristicLimits`, `getCharacteristicLevelChoices`, `isOverRankingCharacteristicLevel`.

Esse arquivo é importado por muitos outros módulos (`sheets/item/context/ability.ts`, `sheets/player/abilities/context.ts`, `abilities/category-links.ts`, etc.), então a divisão deve minimizar o raio de impacto.

### Arquivos a serem lidos

- `src/abilities/rules.ts` (arquivo inteiro)
- `grep -rln "from.*abilities/rules" src` — para levantar todos os pontos de import antes de mexer

### Arquivos a serem criados

- `src/abilities/rules/types.ts` — todos os `export type` (linhas 4-116).
- `src/abilities/rules/data.ts` — `ABILITY_RULES` + os `get*Rule` lookups + `resolveCost`.
- `src/abilities/rules/normalize.ts` — `normalizeAbilityData`, `sanitizeAbilityData`, `collectAbilityModifiers`, `getCategoryLimit`, `getCharacteristicLimit`.
- `src/abilities/rules/cost.ts` — `calculateAbilityCost`.
- `src/abilities/rules/labels.ts` — `buildAbilityOptions`, `getCategoryTag`, `getCategoryLabel`, `listCategoryTags`, `getCategoryTooltip`, `describeEnhancement`, `describeCharacteristicLimits`, `getCharacteristicLevelChoices`, `isOverRankingCharacteristicLevel`.

### Arquivos a serem modificados

- `src/abilities/rules.ts` — vira um barrel: `export * from "./rules/types.js"`, `export * from "./rules/data.js"`, etc. Nenhum import externo precisa mudar nesta etapa.

### Criterios de aceite

- `src/abilities/rules.ts` tem menos de 20 linhas (só re-exports).
- Todos os imports existentes de `abilities/rules.js` continuam funcionando sem alteração (barrel preserva a API pública).
- `npm run build:ts` compila sem erros.
- Comportamento de custo de ability, limites de categoria/característica e opções de UI permanece idêntico.

### Roteiro de desk check

1. Abrir um item `ability` existente na mesa de teste e conferir que categorias, características, enhancements, casting time/cost e o custo total calculado aparecem exatamente como antes.
2. Criar uma ability nova do zero, preencher categorias/características até o limite e confirmar que os limites (`getCategoryLimit`/`getCharacteristicLimit`) continuam bloqueando corretamente.
3. Testar uma ability perto do rank do actor para validar `isOverRankingCharacteristicLevel` (aviso de nível acima do rank).
4. Lançar (cast) a ability na aba de abilities do player e conferir que o card de chat mostra o custo/labels certos.
