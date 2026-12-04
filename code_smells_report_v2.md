# Relatorio de Code Smells (v2) - remasters-rpg

**Escopo**
Analise estatica de `src/`, `templates/` e `scss/` (sem alterar codigo).  
Atendi ao pedido de usar apenas `CODE_SMELLS_PROMPT.md` como instrucao na raiz e ignorar os demais `.md` da raiz.

**Resumo rapido da v2**
- O projeto melhorou em relacao ao baseline anterior: ja existem `src/sheets/player/rolls/flow.ts`, `src/sheets/player/rolls/helpers.ts`, `src/ui/dialogs/form-dialog.ts`, partials HBS reutilizaveis e `scss/components/core/*`.
- O principal gargalo restante migrou de "falta de abstracoes" para "adocao parcial das abstracoes".
- O maior hotspot atual de TS continua sendo `src/sheets/item/context.ts:35` (`buildItemContext`).
- O maior hotspot visual continua sendo `scss/components/chat/_index.scss` com repeticao entre variacoes de chat card.

## A) Inventario e Metricas

Metricas gerais:
- Arquivos analisados: `124`
- Por tipo: `73 ts`, `20 hbs`, `31 scss`
- LoC total (`src/ + templates/ + scss`): `13.706`
- "Arquivo grande" (>500 LoC): `3`
- "Funcao grande" (>80 LoC): `11` confirmadas (top-level + 1 metodo de classe revisado manualmente)
- `switch` extensos: `0` (`switch (` nao encontrado em `src/`)

Top 30 arquivos por LoC:

| # | Arquivo | LoC | Tipo | Motivo provavel |
|---|---|---:|---|---|
| 1 | `scss/components/chat/_index.scss` | 1159 | scss | Variantes de chat cards (check/cast/damage/feat) no mesmo arquivo |
| 2 | `src/abilities/rules.ts` | 694 | ts | Tabela de regras + normalizacao + custo + helpers de descricao/opcoes |
| 3 | `scss/components/item-sheet/_ability.scss` | 550 | scss | Muitos sub-blocos da sheet de ability no mesmo arquivo |
| 4 | `src/sheets/item/context.ts` | 458 | ts | Contexto de varios tipos de item + opcoes + regras de ability |
| 5 | `src/sheets/player/abilities/chat.ts` | 450 | ts | Chat card de cast + interacoes + rolagens secundarias/dano |
| 6 | `templates/items/partials/ability.hbs` | 397 | hbs | Formulario grande com multiplas secoes e listas dinamicas |
| 7 | `scss/components/inventory/_index.scss` | 354 | scss | Tabela/linhas expansiveis/controles/capacidade de carga |
| 8 | `scss/components/sheet-base/_status.scss` | 326 | scss | Cards de status/derived agregados |
| 9 | `src/sheets/player/rolls/damage-eval.ts` | 308 | ts | Parsing/avaliacao de dano + montagem de entradas/modificadores |
| 10 | `src/sheets/player/rolls/check.ts` | 284 | ts | Calculo de check + render de chat card de rolagem |
| 11 | `scss/components/dialogs/_index.scss` | 276 | scss | Estilos de dialogs gerais e dialogos especializados |
| 12 | `src/sheets/item/tags.ts` | 267 | ts | Contexto + editor de tags + sugestoes + UX |
| 13 | `src/sheets/item/ability/category-listeners.ts` | 264 | ts | CRUD/sync de categorias + drag/drop + sync de tags |
| 14 | `src/sheets/player/rolls/damage-dialog.ts` | 262 | ts | Dialogo dinamico de dano com preview e listas editaveis |
| 15 | `src/documents/actor.ts` | 243 | ts | Derived data + rank/reiki + roll methods de actor |
| 16 | `src/sheets/actor/dialogs.ts` | 219 | ts | Varios formularios de actor com HTML inline |
| 17 | `scss/components/sheet-base/_actions.scss` | 214 | scss | Layout/controles da aba de acoes + estilos genericos |
| 18 | `src/sheets/player/actions/listeners.ts` | 206 | ts | Listeners de acoes/ataque/dano/criacao de item |
| 19 | `src/sheets/item/sheet.ts` | 205 | ts | `_updateObject` com coercao/sanitizacao/sync de tags/custo |
| 20 | `templates/actors/partials/tabs/actions.hbs` | 197 | hbs | Variacoes de listas de acoes/ataques/reacoes |
| 21 | `scss/components/item-sheet/_weapon.scss` | 194 | scss | Formulario de weapon e listas de bonus |
| 22 | `scss/components/advantages-feats/_index.scss` | 193 | scss | Lista de feats com detalhes expansiveis e acoes |
| 23 | `scss/components/abilities/_index.scss` | 186 | scss | Cards de PC + tabela de abilities |
| 24 | `src/sheets/actor/listeners.ts` | 176 | ts | Listener raiz de actor sheet + drag/reorder + delegacao |
| 25 | `templates/actors/partials/left-column.hbs` | 166 | hbs | Coluna com varios cards/controles/status |
| 26 | `scss/components/item-sheet/_tags.scss` | 164 | scss | Editor visual de tags + sugestoes |
| 27 | `scss/components/item-sheet/_base.scss` | 162 | scss | Base visual da item sheet e tabs |
| 28 | `src/sheets/player/rolls/damage-chat.ts` | 153 | ts | Render do chat card de dano em string template |
| 29 | `templates/items/partials/weapon.hbs` | 149 | hbs | Formulario de arma com duas listas de bonus semelhantes |
| 30 | `scss/components/skills/_index.scss` | 149 | scss | Grid/linhas de skills e controles |

Hotspots de complexidade (funcoes/metodos >80 linhas):
- `buildItemContext` em `src/sheets/item/context.ts:35` (~424 linhas)
- `setupTagSystem` em `src/sheets/item/tags.ts:46` (~222)
- `bindPlayerActionListeners` em `src/sheets/player/actions/listeners.ts:25` (~182)
- `activateActorListeners` em `src/sheets/actor/listeners.ts:16` (~161)
- `openDamageRollDialog` em `src/sheets/player/rolls/damage-dialog.ts:115` (~148)
- `setupAbilityCategoryListeners` em `src/sheets/item/ability/category-listeners.ts:120` (~145)
- `buildCheckChatContent` em `src/sheets/player/rolls/check.ts:111` (~122)
- `bindPlayerSkillListeners` em `src/sheets/player/skills/listeners.ts:7` (~102)
- `buildDamageEntriesFromItem` em `src/sheets/player/rolls/damage-eval.ts:118` (~102)
- `sanitizeAbilityData` em `src/abilities/rules.ts:468` (~88)
- `prepareDerivedData` (metodo) em `src/documents/actor.ts:12` (~89)

Hotspots por branching aproximado (`if` por arquivo):
- `src/sheets/player/abilities/chat.ts` (`29`)
- `src/sheets/item/tags.ts` (`28`)
- `src/sheets/item/ability/category-listeners.ts` (`27`)
- `src/sheets/item/context.ts` (`24`)
- `src/abilities/rules.ts` (`23`)
- `src/sheets/item/sheet.ts` (`21`)
- `src/sheets/player/rolls/damage-eval.ts` (`18`)
- `src/sheets/actor/listeners.ts` (`18`)
- `src/sheets/player/actions/listeners.ts` (`17`)

Arquivos com imports/exports altos e responsabilidades misturadas:
- `src/abilities/rules.ts` (`2 imports`, `36 exports`): dados de regra + normalizacao + custo + labels/descricoes/opcoes.
- `src/sheets/player/abilities/chat.ts` (`9 imports`): render de card + resolucao de source + rolagens + hook global.
- `src/sheets/item/context.ts` (`7 imports`): composicao de contexto de weapon/ability/category/feat/action.
- `src/sheets/item/sheet.ts` (`9 imports`): ciclo de update + saneamento + sync de categorias/tags + tema/listeners/contexto.
- `src/system.ts` (`8 imports`): bootstrap, templates, settings, hooks de chat e sync de itens.

## B) Duplicacao e Abstracao (JS/TS/HBS)

### 1) Fluxo de rolagem/check/dano/chat card (estado atual: parcialmente abstraido)

**Observacao v2**
- Ja existe uma boa abstracao de fluxo em `src/sheets/player/rolls/flow.ts:34` (`runCheckFlow`) e helpers em `src/sheets/player/rolls/helpers.ts:10`.
- Ainda ha duplicacao relevante na montagem de modificadores e nos binders de interacao de chat.

Ocorrencias (arquivos + funcoes):
- `src/sheets/player/actions/listeners.ts:25` (`bindPlayerActionListeners`) monta modifiers de ataque/arma/PRA/reiki
- `src/sheets/player/skills/listeners.ts:7` (`bindPlayerSkillListeners`) monta modifiers de skill/reiki
- `src/sheets/player/abilities/chat.ts:184` (`buildAttackModifiers`) monta modifiers de cast/ataque
- `src/sheets/player/abilities/chat.ts:380` (`setupAbilityCastChatInteractions`) hook/bind de botoes de card
- `src/sheets/player/rolls/chat.ts:5` (`setupCheckChatInteractions`) hook/bind de card de check
- `src/sheets/player/rolls/damage-apply.ts:68` (`bindDamageCardControls`) bind de card de dano por mensagem

Intencao comum:
- Transformar contexto de actor/item/UI em modifiers e acionar um fluxo de rolagem/chat.
- Registrar comportamento de botoes em chat cards apos `renderChatMessage`.

Diferencas:
- Fonte de modifiers (weapon/skill/ability).
- Regras opcionais (PRA, target DC, reiki surge, botao de dano).
- Escopo do hook (global por tipo de card vs por mensagem especifica).

Proposta de API generica (incremental, reaproveitando o que ja existe):
- `src/sheets/player/rolls/modifiers.ts`
- `buildCommonCheckModifiers(input: { actor, attributeKey?: string, rankBonus?: boolean, manualBonuses?: Array<{ keyPrefix: string; label: string; value: number; typeKey?: string }>, reikiSurge?: { value: number; checked?: boolean } }): RollModifier[]`
- `appendDamageButton(input: { formula: string; actor: any; item?: any }): { formula: string; itemName?: string; itemId?: string } | null`
- `src/ui/chat/binders.ts`
- `registerChatCardActionBinder(config: { selector: string; once?: boolean; bind(root: HTMLElement, chatItem: any, html: JQuery): void }): void`

Plano de migracao incremental:
1. Extrair apenas helpers de modifiers (`rank`, `attribute`, `bonus-array`, `reiki`) sem mudar fluxo.
2. Migrar `skills/listeners.ts` e partes de `actions/listeners.ts`.
3. Migrar `buildAttackModifiers` em `abilities/chat.ts`.
4. Introduzir wrapper de bind de chat card e migrar `check.ts`/`abilities/chat.ts`.

Risco e testes no Foundry:
- Risco: baixo-medio (quebra em tags/modifier labels e hooks duplicados).
- Testar: rolagem de skill, ataque de arma, cast attack, botao de dano no chat, trigger de reiki surge, card delete.

### 2) Construcao de dialogs/forms (estado atual: parcialmente abstraido)

**Observacao v2**
- `openFormDialog` ja existe em `src/ui/dialogs/form-dialog.ts:17` e eh usado em `src/sheets/player/rolls/dialog.ts:91`, `src/sheets/player/rolls/damage-dialog.ts:115`, `src/sheets/actor/dialogs.ts:6`.
- Ainda coexistem `showDialog` (`src/sheets/actor/dialog-utils.ts:3`) e `Dialog.prompt` (`src/sheets/item/ability/characteristic-listeners.ts:85`).

Ocorrencias:
- `src/ui/dialogs/form-dialog.ts:17` (`openFormDialog`)
- `src/sheets/actor/dialog-utils.ts:3` (`showDialog`)
- `src/sheets/player/skills/dialogs.ts:5` (`openSkillSettings`)
- `src/sheets/player/abilities/dialogs.ts:5` (`openCastingAttributeDialog`)
- `src/sheets/actor/dialogs.ts:13`/`:45`/`:82`/`:115`/`:150`/`:184` (familia de dialogs de actor)
- `src/sheets/item/ability/characteristic-listeners.ts:85` (`Dialog.prompt` level picker)

Intencao comum:
- Abrir formulario, capturar valores, validar, retornar payload ou cancelar.

Diferencas:
- Formularios simples (1-3 campos) vs colecoes dinamicas (modifiers/damage rows).
- Validacao inline vs pos-submit.
- Dialogs com submit custom (`roll`) vs save padrao.

Proposta de API generica:
- Evoluir `src/ui/dialogs/form-dialog.ts` com wrappers de alto nivel:
- `openSimpleFieldsDialog<T>(config: { title, fields: FieldDef[], submitLabel?, transform(values): T })`
- `openSelectPrompt<T extends string | number>(config: { title, label, options, selected }): Promise<T | null>`

Plano de migracao incremental:
1. Migrar `openCastingAttributeDialog` e `openSkillSettings` para `openFormDialog`.
2. Substituir `Dialog.prompt` do level picker por `openSelectPrompt`.
3. Opcional: padronizar `readDialogRawValue/readDialogNumber` como helpers de `ui/dialogs`.

Risco e testes no Foundry:
- Risco: medio (UX/teclas Enter/Escape e labels de botoes).
- Testar: cancel/save, validacao numerica, level picker de characteristic, roll dialog, damage dialog preview.

### 3) Validacao e parsing de dados (formulas, tags, ability config)

**Observacao v2**
- Houve progresso: `normalizeAbilityConfig`/`normalizeDamageType` ja estao centralizados em `src/abilities/normalizers.ts:25` e `src/abilities/normalizers.ts:41`.
- O maior ponto de duplicacao restante esta em normalizacao/dedupe/merge de tags e em normalizacao de bonus arrays de ability config em listeners.

Ocorrencias:
- `src/abilities/normalizers.ts:41` (`normalizeAbilityConfig`)
- `src/sheets/item/ability/bonus-listeners.ts:1` e `src/sheets/item/ability/bonus-listeners.ts:9` (normalizers locais de bonuses)
- `src/sheets/item/tags.ts:6` (`buildTagContext`) e `src/sheets/item/tags.ts:60` (`readTags`) repetem normalizacao/dedupe
- `src/sheets/item/sheet.ts:20`/`:31`/`:41` (`normalizeTagEntries`, `dedupeTagEntries`, `syncAbilityAutoTags`)
- `src/sheets/item/ability/category-listeners.ts:16`/`:31` (`normalizeTags`, `dedupeTags`)
- `src/abilities/category-effects.ts:12` (`normalizeTags`)
- `src/sheets/player/item-summary.ts:27` (`collectItemTags`) parcialmente sobreposto a normalizacao de tags

Intencao comum:
- Normalizar arrays heterogeneos (`string` vs `{name, tooltip}`), deduplicar por nome, preservar tags manuais e mesclar tags gerenciadas.

Diferencas:
- Algumas rotinas preservam `tooltip`, outras nao.
- Algumas excluem tag de tipo (`item.type`), outras nao.
- Algumas fazem merge de tags gerenciadas por category/characteristics.

Proposta de API generica:
- `src/utils/tags.ts`
- `normalizeTagEntries(raw, opts?: { excludeNames?: string[]; fillTooltip?: (name) => string }): Array<{ name: string; tooltip: string }>`
- `dedupeTagEntries(entries)`
- `mergeManagedTags(input: { current, managedNames, nextManaged }): TagEntry[]`
- `collectTagNames(raw): string[]`
- `src/abilities/normalizers.ts`
- Exportar `normalizeAbilityAttackBonuses(raw)` e `normalizeAbilityDamageBonuses(raw)` para uso em `bonus-listeners.ts`

Plano de migracao incremental:
1. Extrair `utils/tags.ts` e cobrir com testes unitarios de casos `string/object`, case-insensitive e exclusao de `item.type`.
2. Migrar `item/tags.ts` e `item/sheet.ts`.
3. Migrar `item/ability/category-listeners.ts` e `abilities/category-effects.ts`.
4. Migrar `bonus-listeners.ts` para normalizers compartilhados.

Risco e testes no Foundry:
- Risco: medio-alto (persistencia de tags e automacao de tags de ability).
- Testar: add/edit/remove tags, tags automticas de ability, sync de category-effect -> ability, bonus rows attack/damage de ability.

### 4) Renderizacao/templating repetido (HBS + HTML string em TS)

**Observacao v2**
- Ja houve bom progresso em HBS: `section-header`, `item-row-actions` e `item-row` foram extraidos (`templates/actors/partials/components/*.hbs`).
- O maior bloco restante de repeticao esta nos chat cards renderizados como string template em TS.

Ocorrencias:
- `src/sheets/player/rolls/check.ts:111` (`buildCheckChatContent`)
- `src/sheets/player/rolls/damage-chat.ts:101` (`buildDamageChatContent`)
- `src/sheets/player/abilities/chat.ts:230` (`buildCastChatContent`)
- `src/sheets/player/feats/chat.ts:3` (`sendFeatToChat` monta card inline)
- `src/sheets/player/inventory/chat.ts:3` (`sendInventoryItemToChat` monta HTML inline)
- `templates/actors/partials/components/item-row.hbs:1` (duas variantes no mesmo partial, com blocos de detalhes repetidos em `:59` e `:111`)
- `templates/items/partials/weapon.hbs:52` e `templates/items/partials/weapon.hbs:111` (duas listas de bonus com estrutura quase identica)
- `templates/items/partials/ability.hbs` (linhas add/remove e blocos list-driven repetidos, ex. `:47`, `:129`, `:158`, `:280`, `:366`)

Intencao comum:
- Renderizar card/lista/linha com estrutura comum (cabecalho, tags, detalhes, acoes) e variacoes de conteudo.

Diferencas:
- Tipos de dados e botoes por card.
- Algumas estruturas exigem `TextEditor.enrichHTML`.
- Algumas precisam de atributos `data-*` para interacao de chat.

Proposta de API generica:
- `src/ui/chat/render.ts`
- `renderChatCard(templateName: string, data: any): Promise<string>`
- `templates/chat/cards/_meta-header.hbs`
- `templates/chat/cards/_tag-list.hbs`
- `templates/chat/cards/check.hbs`, `damage.hbs`, `cast.hbs`, `feat.hbs`, `inventory-item.hbs`
- `templates/items/partials/components/bonus-row.hbs` (para `weapon` e parte de `ability`)

Plano de migracao incremental:
1. Extrair partial de meta header/tag list de chat.
2. Migrar `feat` e `inventory` (menor complexidade).
3. Migrar `damage` e `check`.
4. Migrar `cast` por ultimo (mais interacoes e `data-*`).

Risco e testes no Foundry:
- Risco: medio (quebra visual/markup de dataset para listeners).
- Testar: render de cards, `data-action` em chat, enriquecimento de descricao, localizacao PT/EN.

### 5) Helpers repetidos (formatadores, i18n, labels, listeners de UI)

**Observacao v2**
- `escapeHtml`/`formatSigned` ja foram centralizados em `src/utils/text.ts:1` e `src/utils/text.ts:9`.
- O proximo alvo de helper repetido e mais "comportamental": lookup de item por `data-id`, confirm delete, toggle de detalhes, bind de `data-action`.

Ocorrencias:
- `src/sheets/player/inventory/listeners.ts:8`/`:21`/`:34`/`:68`/`:75`
- `src/sheets/player/feats/listeners.ts:20`/`:29`/`:38`/`:47`
- `src/sheets/player/abilities/listeners.ts:30`/`:37`
- `src/sheets/player/actions/listeners.ts:26`/`:35`/`:44`/`:53`
- `src/sheets/actor/listeners.ts:17` ate `:56` (muitos handlers simples por `data-action`)
- Hooks de chat:
  - `src/sheets/player/rolls/chat.ts:5`
  - `src/sheets/player/abilities/chat.ts:380`
  - `src/sheets/player/rolls/damage-apply.ts:68`

Intencao comum:
- Resolver actor item por `data-id`, executar acao segura, confirmar exclusao, alternar detalhe de linha, registrar handlers de `data-action`.

Diferencas:
- Escopo (aba especifica vs sheet inteiro).
- Tipo de item/confirmacao.
- Alguns handlers sao sync, outros async.

Proposta de API generica:
- `src/ui/events/data-action-router.ts`
- `bindDataActions(root: JQuery | HTMLElement, handlers: Record<string, (event, el) => void | Promise<void>>): void`
- `src/ui/items/owned-item-actions.ts`
- `getOwnedItemFromEvent(actor, event): any | null`
- `confirmDeleteItem(item, config?: { titleKey; bodyKey }): Promise<boolean>`
- `toggleExpandedRow(button, rowSelector: string, aria?: boolean): void`
- `src/ui/chat/hooks.ts`
- `ensureChatHookRegistered(key: string, cb: (...args) => void): void`

Plano de migracao incremental:
1. Introduzir `getOwnedItemFromEvent` e `toggleExpandedRow` (baixo risco).
2. Migrar inventory/feats/abilities listeners.
3. Extrair `bindDataActions` para `actor/listeners.ts` e `actions/listeners.ts`.
4. Padronizar registro de hooks de chat.

Risco e testes no Foundry:
- Risco: baixo-medio.
- Testar: abrir item, deletar item (confirm), expandir detalhes de inventory/feat/ability, handlers duplicados apos re-render.

## C) Componentes e Arquitetura UI

Componentes/UI candidatos (estado atual + proximo passo):

- **Ja existe (bom progresso):**
  - Partial de cabecalho de secao: `templates/actors/partials/components/section-header.hbs:1`
  - Partial de acoes de linha: `templates/actors/partials/components/item-row-actions.hbs:1`
  - Partial de linha de item/ability: `templates/actors/partials/components/item-row.hbs:1`
  - Base de estilos/core mixins: `scss/components/core/_components.scss:4`

- **Ainda candidatos fortes a reuso:**
  - Chat card base/header/tags (TS + SCSS): `check`, `cast`, `damage`, `feat`
  - `item-row` detail panel (bloco de tags + descricao) compartilhado entre inventory/ability no mesmo partial
  - `data-action` dispatcher para sheet listeners
  - Helpers de drag/reorder binding por lista em `src/sheets/actor/listeners.ts:91`-`:175`

Antes (estado atual resumido):

```text
src/sheets/player/rolls/flow.ts              # fluxo de check abstraido (bom)
src/ui/dialogs/form-dialog.ts                # dialog base (bom)
templates/actors/partials/components/*.hbs   # partials base (bom)
src/sheets/player/*/chat.ts                  # cards de chat ainda em string template
src/sheets/actor/listeners.ts                # listener raiz monolitico + drag/reorder
src/sheets/item/context.ts                   # contexto de item monolitico
scss/components/core/*                       # base de mixins/tokens (adocao parcial)
scss/components/chat/_index.scss             # variantes repetidas de chat card
```

Depois (sugestao arquitetural, sem codar agora):

```text
src/ui/chat/render.ts
src/ui/chat/hooks.ts
src/ui/events/data-action-router.ts
src/ui/items/owned-item-actions.ts
src/utils/tags.ts
src/sheets/item/context/base.ts
src/sheets/item/context/weapon.ts
src/sheets/item/context/ability.ts
src/sheets/item/context/category-effect.ts
templates/chat/cards/_meta-header.hbs
templates/chat/cards/_tag-list.hbs
templates/chat/cards/check.hbs
templates/chat/cards/damage.hbs
templates/chat/cards/cast.hbs
templates/chat/cards/feat.hbs
templates/chat/cards/inventory-item.hbs
templates/items/partials/components/bonus-row.hbs
scss/components/core/_chat-card.scss
scss/components/core/_buttons.scss
```

## D) CSS/SCSS: Genericos e Design System Leve

**Observacao v2**
- Ja existe uma camada `core` com tokens/mixins/componentes:
  - `scss/components/core/_tokens.scss:1`
  - `scss/components/core/_mixins.scss:3`
  - `scss/components/core/_components.scss:4`
- O smell principal agora eh "adocao parcial/inconsistente", nao ausencia total de base.

Mapa de seletores/blocos repetidos (com referencias):

1. Wrapper de chat-message por tipo de card repetido 4x
- Check: `scss/components/chat/_index.scss:4`, `:11`, `:15`
- Cast: `scss/components/chat/_index.scss:492`, `:499`, `:503`
- Damage: `scss/components/chat/_index.scss:665`, `:672`, `:676`
- Feat: `scss/components/chat/_index.scss:1002`, `:1009`, `:1013`

2. Estrutura de chat card repetida (mesma intencao + estrutura similar)
- `.rmrpg-*-card`, `header`, `avatar`, `meta`, `name`, `user`, `title`, `divider`, `tags`, `tag`
- Check cluster: `scss/components/chat/_index.scss:21` ate `:98`
- Cast cluster: `scss/components/chat/_index.scss:509` ate `:591`
- Damage cluster: `scss/components/chat/_index.scss:682` ate `:765`
- Feat cluster: `scss/components/chat/_index.scss:1019` ate `:1105`
- Observacao: `@include c.chat-card-shell` ja ajuda (`scss/components/chat/_index.scss:22`), mas o restante ainda repete.

3. Botoes de icone "editar/remover/perigo" repetidos
- `scss/components/inventory/_index.scss:249` (`.item-edit`)
- `scss/components/inventory/_index.scss:265` (`.item-delete`)
- `scss/components/sheet-base/_actions.scss:172` (`.action-item-delete`)
- `scss/components/skills/_index.scss:134` (`.skill-remove`)
- `scss/components/advancements/_index.scss:43` (`.advancement-remove`)
- `scss/components/item-sheet/_weapon.scss:182` (`.weapon-remove`)
- `scss/components/item-sheet/_ability.scss:482` (`.ability-remove`)
- Contraste positivo: `scss/components/advantages-feats/_index.scss:116` ja usa `@include c.icon-action-button(...)`

4. Surface cards / panels repetidos (alguns ainda sem core mixin)
- `scss/components/abilities/_index.scss:15` (`.pc-card`)
- `scss/components/abilities/_index.scss:143` (`.abilities-list-section`)
- `scss/components/inventory/_index.scss:52` (`.equipment-category`)
- Ja migrados para core (bom exemplo): `scss/components/inventory/_index.scss:18`, `scss/components/inventory/_index.scss:38`

5. Details panels expansivos com padrao parecido
- `scss/components/inventory/_index.scss:277` (`.item-details`)
- `scss/components/advantages-feats/_index.scss:127` (`.feat-details`)

Sugestao de tokens (expandir `scss/components/core/_tokens.scss`):
- Spacing: `$space-1..$space-6`
- Font sizes/weights: `$font-xs/$font-sm/$font-md`, `$fw-semibold/$fw-bold`
- Semanticos: `$danger-border`, `$danger-fg`, `$muted-bg`, `$muted-border`
- Shadows: `$shadow-card`, `$shadow-focus`
- Control sizes: `$control-sm/$control-md/$control-lg` (alguns parecem repetidos em varios arquivos)

Sugestao de mixins/componentes base (SCSS):
- `@mixin danger-icon-button($size, $radius)`
- `@mixin details-panel()`
- `@mixin chat-card-header($prefix)` ou placeholder `%chat-card-header`
- `@mixin chat-tag-pill($variant)`
- `@mixin section-panel()`

Sugestao de nomenclatura:
- Hibrido (recomendado): manter classes atuais `.rmrpg-*` e introduzir primitives reutilizaveis em `core`.
- Evitar troca massiva de naming agora; priorizar mixins/placeholders/aliases.

Estrategia de compatibilidade (sem quebrar sheets):
1. Criar mixins/placeholders em `core` sem remover seletores existentes.
2. Migrar por arquivo (ex.: `advantages-feats`, depois `inventory`, depois `item-sheet`).
3. Em chat, extrair primeiro wrappers/headers/tags; depois componentes de detalhes.
4. So remover estilos duplicados apos validar visualmente todas as sheets/cards.

## E) Relatorio Final

### Resumo executivo (<=15 linhas)
1. O projeto evoluiu bem: ja existem abstrações importantes (`runCheckFlow`, `openFormDialog`, partials HBS e `scss/components/core/*`).
2. O problema principal atual nao eh mais "falta de arquitetura", e sim "adocao parcial" dessas bases.
3. Ha `3` arquivos >500 LoC e `11` funcoes/metodos >80 linhas confirmados.
4. O maior hotspot de TS e `buildItemContext` em `src/sheets/item/context.ts:35`.
5. O maior hotspot de UI/CSS e `scss/components/chat/_index.scss`, ainda com forte repeticao entre variantes de chat card.
6. Em dados, a maior duplicacao restante esta em normalizacao/dedupe/merge de tags (espalhada em pelo menos 5 arquivos).
7. Em dialogs, coexistem `openFormDialog`, `showDialog` e `Dialog.prompt`, indicando padrao ainda incompleto.
8. Em HBS, houve progresso com partials, mas chat cards ainda estao em TS string templates e `item-row.hbs` ainda concentra variantes com blocos repetidos.
9. O melhor ROI imediato e extrair `utils/tags.ts` + consolidar botoes de icone/perigo em SCSS core.
10. O maior refactor estrutural de medio prazo continua sendo migrar chat cards para HBS + mixins SCSS compartilhados.

### Top 10 refactors priorizados (Impacto x Esforco x Risco)

| # | Refactor | Impacto | Esforco | Risco |
|---|---|---:|---:|---:|
| 1 | Quebrar `buildItemContext` por tipo (`weapon/ability/category/feat/action`) | 5 | 4 | 3 |
| 2 | Centralizar normalizacao/dedupe/merge de tags em `src/utils/tags.ts` | 5 | 2 | 3 |
| 3 | Extrair mixins SCSS de chat card (header/meta/tags) e reduzir repeticao em `chat/_index.scss` | 5 | 3 | 2 |
| 4 | Migrar chat cards TS string templates para HBS (`check/damage/cast/feat`) | 5 | 4 | 3 |
| 5 | Consolidar `showDialog`/`Dialog.prompt` sobre `openFormDialog` (+ select prompt) | 4 | 2 | 2 |
| 6 | Introduzir helper de `data-action` router para listeners de sheet | 4 | 3 | 2 |
| 7 | Extrair helpers de modifiers de check (skill/action/ability) reaproveitando `runCheckFlow` | 4 | 2 | 2 |
| 8 | Padronizar botoes de icone/perigo via `core` (`danger-icon-button`) | 4 | 2 | 1 |
| 9 | Dividir `activateActorListeners` em subfuncoes (`dialogs`, `inline-inputs`, `drag-reorder`) | 4 | 3 | 2 |
| 10 | Extrair partial reutilizavel para linhas de bonus (`weapon` + blocos similares em `ability`) | 3 | 3 | 2 |

### Acoes curtas (quick wins)
1. Criar `src/utils/tags.ts` com `normalizeTagEntries`/`dedupeTagEntries` e migrar `item/tags.ts` e `item/sheet.ts`.
2. Fazer `bonus-listeners.ts` consumir normalizers exportados de `src/abilities/normalizers.ts`.
3. Adicionar mixin SCSS `danger-icon-button` e aplicar em `inventory`, `skills`, `advancements`, `item-sheet`, `sheet-base`.
4. Substituir `showDialog` em `src/sheets/player/abilities/dialogs.ts` e `src/sheets/player/skills/dialogs.ts` por `openFormDialog`.
5. Extrair subfuncoes internas de `activateActorListeners` sem mudar API publica.
6. Extrair partial de "chat meta header" (avatar/nome/user) para acelerar migracao de cards.

### Acoes estruturais (refactors maiores)
1. Modularizar `src/sheets/item/context.ts` em builders por tipo + registrador por `item.type`.
2. Migrar `buildCheckChatContent`, `buildDamageChatContent`, `buildCastChatContent` e `sendFeatToChat` para `templates/chat/cards/`.
3. Criar camada `src/ui/chat/` para render e bind de interacoes de cards.
4. Evoluir `scss/components/core/*` para cobrir chat cards, details panels e botoes de acao/perigo.
5. Introduzir `bindDataActions` / helpers de item-owned para reduzir repeticao nos listeners de player/actor.

### Checklist de validacao no Foundry (itens a testar)
1. Abrir sheets de `player`, `npc` e `summon` sem erro de render/template.
2. Testar reorder por drag/drop em feats, abilities, inventory e actions.
3. Testar dialogs de actor (`HP`, `Defense`, `Derived`, `Resistance`, `Reiki`).
4. Testar dialogs de skill e atributo de conjuracao (cancel/save/inputs invalidos).
5. Testar rolagem de skill, derived e ataque via `runCheckFlow`.
6. Testar cast de ability (ataque, secondary em multi-target, dano).
7. Testar card de check com botao de dano e opcao `gmSecretTargetInfo` (GM vs jogador).
8. Testar card de dano (aplicar, metade, dobro, soak toggle) e update de HP.
9. Testar item sheets de `weapon`, `ability`, `category-effect`, `feat` com add/remove de listas.
10. Testar sync de category-effect -> ability (custo + tags).
11. Testar editor de tags (add/edit/remove/sugestoes/foco/perda de foco).
12. Testar tema `punkCityTheme` e re-render das janelas apos troca.

