---
id: TICKET-06
titulo: Modularizar src/sheets/player/abilities/chat.ts
prioridade: Alta
estimativa: M
status: todo
depende_de: []
---

### Objetivo

Dividir `src/sheets/player/abilities/chat.ts` (416 linhas, segundo maior arquivo do projeto) em submódulos por responsabilidade, deixando o arquivo original como orquestrador enxuto — mesmo padrão já usado com sucesso em `sheets/item/context.ts` (EPIC 5 do `code_smells_sprint_v2.md`).

### Contexto / Por que

O arquivo mistura, em blocos claramente separáveis:

- **Resolução de fonte do cast** (linhas 28-84): `safeFromUuid`, `resolveCastSourceFromCard`, `getAbilityFeatureState`.
- **Resolução de atributo/DC/label** (linhas 85-181): `resolveCastingAttribute`, `resolveCde`, `resolveSecondaryAttribute`, `resolveSecondaryDc`, `resolveSecondaryLabel`, `collectSecondaryRollTargets`, `resolveDestructionBaseFormula`, `resolveDamageFallbackFormula`, `resolveCastReikiPlan`.
- **Montagem de modifiers de ataque** (linhas 182-227): `buildAttackModifiers`.
- **Render do conteúdo do card** (linhas 228-278): `buildCastChatContent`.
- **Disparo de rolagens** (linhas 279-354): `rollAbilityAttack`, `rollAbilitySecondaryForSelectedTargets`, `rollAbilityDamage`.
- **Hook global de interação do card + entrypoint** (linhas 355-416): `setupAbilityCastChatInteractions`, `sendCastAbilityToChat` (únicos exports hoje).

### Arquivos a serem lidos

- `src/sheets/player/abilities/chat.ts` (arquivo inteiro)
- `src/ui/chat/hooks.ts`, `src/ui/chat/render.ts` (para reaproveitar os binders já existentes em vez de duplicar lógica de hook)

### Arquivos a serem criados

- `src/sheets/player/abilities/chat/source.ts` — resolução de fonte/estado do cast.
- `src/sheets/player/abilities/chat/resolvers.ts` — resolução de atributo/DC/label/plano de reiki.
- `src/sheets/player/abilities/chat/modifiers.ts` — `buildAttackModifiers`.
- `src/sheets/player/abilities/chat/content.ts` — `buildCastChatContent`.
- `src/sheets/player/abilities/chat/rolls.ts` — `rollAbilityAttack`, `rollAbilitySecondaryForSelectedTargets`, `rollAbilityDamage`.

### Arquivos a serem modificados

- `src/sheets/player/abilities/chat.ts` — mantém só `setupAbilityCastChatInteractions` e `sendCastAbilityToChat`, importando dos submódulos acima. Continua sendo o único ponto de import externo (nenhum caller fora deste diretório deve precisar mudar).

### Criterios de aceite

- `chat.ts` fica com menos de 100 linhas.
- API pública inalterada: só `setupAbilityCastChatInteractions` e `sendCastAbilityToChat` continuam exportados de `chat.ts`.
- `npm run build:ts` compila sem erros.
- Nenhuma regressão nos fluxos de cast (ver roteiro abaixo).

### Roteiro de desk check

1. Lançar (cast) uma ability de ataque na aba de abilities do player e conferir que o card de chat mostra corretamente atributo/CDE/modifiers.
2. Testar uma ability com rolagem secundária (ex.: com alvo selecionado) e conferir `resolveSecondaryDc`/`collectSecondaryRollTargets` continuam funcionando (múltiplos alvos, DC correta).
3. Testar uma ability com dano (destruction die por nível) e conferir a fórmula de dano no botão do card.
4. Clicar nos botões do card de chat gerado (ataque, dano, secundária) e confirmar que os hooks de interação (`setupAbilityCastChatInteractions`) continuam disparando as rolagens certas sem duplicar binds após reabrir/re-renderizar mensagens antigas.
