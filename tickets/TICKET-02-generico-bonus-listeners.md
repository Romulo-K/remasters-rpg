---
id: TICKET-02
titulo: Extrair helper generico de add/remove de linhas de bonus
prioridade: Alta
estimativa: P
status: todo
depende_de: []
---

### Objetivo

Eliminar a duplicação entre os 4 handlers de `setupAbilityBonusListeners` (add/remove de bonus de ataque e de dano) extraindo um helper genérico de "adicionar/remover linha de uma lista de config".

### Contexto / Por que

`src/sheets/item/ability/bonus-listeners.ts` (43 linhas) tem 4 handlers quase idênticos:

- `ability-attack-bonus-add` (linhas 6-12) e `ability-damage-bonus-add` (linhas 25-31) — mesma estrutura: `_onSubmit` preventivo, normaliza array, `push` de linha vazia, `update`.
- `ability-attack-bonus-remove` (linhas 14-23) e `ability-damage-bonus-remove` (linhas 33-42) — mesma estrutura: valida índice, `_onSubmit` preventivo, normaliza array, `splice`, `update`.

Só variam: o seletor `data-action`, o path do campo (`system.abilityConfig.attack.bonuses` vs `.damage.bonuses`), a função de normalização (`normalizeAttackBonusConfig` vs `normalizeDamageBonusConfig`) e a linha vazia default (`{ label: "", value: 0 }` vs `{ formula: "", type: "physical" }`).

### Arquivos a serem lidos

- `src/sheets/item/ability/bonus-listeners.ts`
- `src/abilities/normalizers.ts`

### Arquivos a serem modificados

- `src/sheets/item/ability/bonus-listeners.ts` — introduzir uma função local `bindBonusListListeners(html, config)` com assinatura:

```ts
type BonusListConfig<T> = {
  addAction: string;
  removeAction: string;
  path: string; // ex: "system.abilityConfig.attack.bonuses"
  normalize: (raw: unknown) => T[];
  emptyRow: () => T;
};
```

  e chamá-la duas vezes (uma para attack, uma para damage) dentro de `setupAbilityBonusListeners`.

### Criterios de aceite

- `bonus-listeners.ts` fica sem os 4 blocos duplicados; a lógica de add/remove existe em um único lugar.
- Adicionar e remover bonus de ataque continua funcionando (persiste no item, reabre a sheet com os valores certos).
- Adicionar e remover bonus de dano continua funcionando, incluindo o campo `type` (`physical`, etc).
- Índices fora do range continuam sendo ignorados (mesmo comportamento de guarda que existe hoje nas linhas 17 e 36).

### Roteiro de desk check

1. Abrir um item do tipo `ability` na mesa de teste.
2. Na aba de configuração de ataque, adicionar 2 bonus, preencher label/valor, salvar e reabrir a sheet — confirmar que os valores persistiram.
3. Remover um dos bonus de ataque e confirmar que o restante permanece com os valores corretos (sem deslocar índices errado).
4. Repetir os passos 2-3 para bonus de dano, incluindo trocar o `type` do bonus.
