# Code Smells Sprint v2 - remasters-rpg

Abaixo estao as tarefas estruturadas no papel de Scrum Master, derivadas diretamente do `code_smells_report_v2.md`.

As tarefas estao organizadas como User Stories tecnicas, com:

* Objetivo claro
* Arquivos a serem lidos
* Arquivos a serem criados
* Arquivos a serem modificados
* Criterios de aceite
* Prioridade
* Dependencias explicitas

---

# EPIC 1 - Normalizacao e Tags (maior ROI imediato)

Baseado nos hotspots de duplicacao de normalizacao/dedupe/merge de tags e normalizacao de bonuses de ability.

---

## TASK 1.1 - Centralizar normalizacao de tags em util compartilhado

### Objetivo

Eliminar duplicacao de `normalize/dedupe/merge` de tags espalhada entre item sheet, listeners e effects.

### Arquivos a serem LIDOS

* `src/sheets/item/tags.ts`
* `src/sheets/item/sheet.ts`
* `src/sheets/item/ability/category-listeners.ts`
* `src/abilities/category-effects.ts`
* `src/sheets/player/item-summary.ts`

### Arquivos a serem CRIADOS

* `src/utils/tags.ts`

Exportar:

```ts
normalizeTagEntries(raw, opts?): Array<{ name: string; tooltip: string }>
dedupeTagEntries(entries): Array<{ name: string; tooltip: string }>
mergeManagedTags(input): Array<{ name: string; tooltip: string }>
collectTagNames(raw): string[]
```

### Arquivos a serem MODIFICADOS

* `src/sheets/item/tags.ts`
* `src/sheets/item/sheet.ts`
* `src/sheets/item/ability/category-listeners.ts`
* `src/abilities/category-effects.ts`
* `src/sheets/player/item-summary.ts`

### Criterios de Aceite

* Fluxo de add/edit/remove de tags continua funcional.
* Tags manuais e gerenciadas continuam sincronizadas corretamente.
* Nao existem mais implementacoes duplicadas de normalizacao de tags.

### Prioridade

Muito Alta

### Dependencias

* Nenhuma

---

## TASK 1.2 - Reutilizar normalizers de bonuses de ability

### Objetivo

Mover normalizacao de attack/damage bonuses para `abilities/normalizers.ts` e remover normalizers locais.

### Arquivos a serem LIDOS

* `src/abilities/normalizers.ts`
* `src/sheets/item/ability/bonus-listeners.ts`
* `src/sheets/item/context.ts`

### Arquivos a serem MODIFICADOS

* `src/abilities/normalizers.ts`
* `src/sheets/item/ability/bonus-listeners.ts`
* `src/sheets/item/context.ts`

### Criterios de Aceite

* Bonus de attack/damage continuam persistindo sem regressao.
* `bonus-listeners.ts` nao possui normalizadores duplicados.
* Tipagem dos dados de ability permanece consistente.

### Prioridade

Alta

### Dependencias

* TASK 1.1 (recomendado para padrao unico de dados)

---

# EPIC 2 - Dialogs e UX de formularios

Baseado na coexistencia de `openFormDialog`, `showDialog` e `Dialog.prompt`.

---

## TASK 2.1 - Padronizar dialogs simples sobre openFormDialog

### Objetivo

Consolidar dialogs simples em uma API unica para reduzir duplicacao e divergencia de UX.

### Arquivos a serem LIDOS

* `src/ui/dialogs/form-dialog.ts`
* `src/sheets/actor/dialog-utils.ts`
* `src/sheets/player/skills/dialogs.ts`
* `src/sheets/player/abilities/dialogs.ts`
* `src/sheets/item/ability/characteristic-listeners.ts`

### Arquivos a serem MODIFICADOS

* `src/ui/dialogs/form-dialog.ts`
* `src/sheets/player/skills/dialogs.ts`
* `src/sheets/player/abilities/dialogs.ts`
* `src/sheets/item/ability/characteristic-listeners.ts`

### Criterios de Aceite

* Cancel/Save funcionando em todos os dialogs migrados.
* `Dialog.prompt` remanescente substituido por wrapper compartilhado.
* Validacao numerica e select prompt funcionam igual ao comportamento atual.

### Prioridade

Alta

### Dependencias

* Nenhuma

---

# EPIC 3 - Eventos de UI e listeners

Baseado na repeticao de `data-action`, lookup de item e toggles de detalhe em listeners de sheet.

---

## TASK 3.1 - Criar router de data-action e helpers de item

### Objetivo

Padronizar binding de acoes para reduzir boilerplate e erros de manutencao.

### Arquivos a serem LIDOS

* `src/sheets/actor/listeners.ts`
* `src/sheets/player/inventory/listeners.ts`
* `src/sheets/player/feats/listeners.ts`
* `src/sheets/player/abilities/listeners.ts`
* `src/sheets/player/actions/listeners.ts`

### Arquivos a serem CRIADOS

* `src/ui/events/data-action-router.ts`
* `src/ui/items/owned-item-actions.ts`

Exportar:

```ts
bindDataActions(root, handlers): void
getOwnedItemFromEvent(actor, event): any | null
confirmDeleteItem(item, config?): Promise<boolean>
toggleExpandedRow(button, rowSelector, aria?): void
```

### Arquivos a serem MODIFICADOS

* `src/sheets/player/inventory/listeners.ts`
* `src/sheets/player/feats/listeners.ts`
* `src/sheets/player/abilities/listeners.ts`
* `src/sheets/player/actions/listeners.ts`

### Criterios de Aceite

* Acoes de abrir/deletar/expandir item continuam funcionais.
* Confirmacoes de delete continuam aparecendo.
* Sem regressao de handlers duplicados apos re-render.

### Prioridade

Alta

### Dependencias

* TASK 2.1 (opcional, para reuso consistente em confirmacoes/dialogs)

---

## TASK 3.2 - Quebrar activateActorListeners em submodulos

### Objetivo

Reduzir complexidade do listener raiz e separar responsabilidades por dominio.

### Arquivos a serem LIDOS

* `src/sheets/actor/listeners.ts`

### Arquivos a serem CRIADOS

* `src/sheets/actor/listeners/dialog-actions.ts`
* `src/sheets/actor/listeners/inline-actions.ts`
* `src/sheets/actor/listeners/drag-reorder.ts`

### Arquivos a serem MODIFICADOS

* `src/sheets/actor/listeners.ts`

### Criterios de Aceite

* Drag/reorder continua funcional em todas as listas.
* Dialog actions continuam abrindo corretamente.
* Nao ha regressao de bind de eventos apos re-render da sheet.

### Prioridade

Media-Alta

### Dependencias

* TASK 3.1

---

# EPIC 4 - Chat Cards e renderizacao

Baseado na repeticao restante em chat cards TS string templates e hooks de interacao.

---

## TASK 4.1 - Criar base de render de chat card com templates HBS

### Objetivo

Migrar cards simples para HBS e criar base reutilizavel de header/tags.

### Arquivos a serem LIDOS

* `src/sheets/player/feats/chat.ts`
* `src/sheets/player/inventory/chat.ts`
* `src/sheets/player/rolls/check.ts`
* `templates/chat/` (estrutura atual)

### Arquivos a serem CRIADOS

* `src/ui/chat/render.ts`
* `templates/chat/cards/_meta-header.hbs`
* `templates/chat/cards/_tag-list.hbs`
* `templates/chat/cards/feat.hbs`
* `templates/chat/cards/inventory-item.hbs`

### Arquivos a serem MODIFICADOS

* `src/sheets/player/feats/chat.ts`
* `src/sheets/player/inventory/chat.ts`

### Criterios de Aceite

* Chat cards de feat e item de inventario renderizam igual ao visual atual.
* Localizacao e enriquecimento de texto continuam corretos.
* Sem regressao de data attributes usados por listeners.

### Prioridade

Media-Alta

### Dependencias

* Nenhuma

---

## TASK 4.2 - Migrar check, damage e cast para HBS + binder comum

### Objetivo

Concluir migracao dos cards mais complexos e padronizar binding de acoes em chat.

### Arquivos a serem LIDOS

* `src/sheets/player/rolls/check.ts`
* `src/sheets/player/rolls/damage-chat.ts`
* `src/sheets/player/abilities/chat.ts`
* `src/sheets/player/rolls/chat.ts`
* `src/sheets/player/rolls/damage-apply.ts`

### Arquivos a serem CRIADOS

* `src/ui/chat/hooks.ts`
* `templates/chat/cards/check.hbs`
* `templates/chat/cards/damage.hbs`
* `templates/chat/cards/cast.hbs`

### Arquivos a serem MODIFICADOS

* `src/sheets/player/rolls/check.ts`
* `src/sheets/player/rolls/damage-chat.ts`
* `src/sheets/player/abilities/chat.ts`
* `src/sheets/player/rolls/chat.ts`
* `src/sheets/player/rolls/damage-apply.ts`

### Criterios de Aceite

* Botao de dano, apply/half/double e interacoes de cast permanecem funcionais.
* Hooks de chat nao duplicam bind apos multiplos renders.
* Cards seguem o mesmo layout e dados esperados.

### Prioridade

Alta

### Dependencias

* TASK 4.1

---

# EPIC 5 - Modularizacao de hotspots TS

Baseado no principal hotspot atual: `src/sheets/item/context.ts`.

---

## TASK 5.1 - Modularizar buildItemContext por tipo de item

### Objetivo

Separar builders por dominio (`weapon`, `ability`, `category-effect`, `feat`, `action`) e reduzir complexidade.

### Arquivos a serem LIDOS

* `src/sheets/item/context.ts`
* `src/abilities/rules.ts`
* `src/sheets/item/sheet.ts`

### Arquivos a serem CRIADOS

* `src/sheets/item/context/base.ts`
* `src/sheets/item/context/weapon.ts`
* `src/sheets/item/context/ability.ts`
* `src/sheets/item/context/category-effect.ts`
* `src/sheets/item/context/feat.ts`
* `src/sheets/item/context/action.ts`

### Arquivos a serem MODIFICADOS

* `src/sheets/item/context.ts`

### Criterios de Aceite

* Contexto de todos os tipos de item continua correto no render da sheet.
* Custos, tags e listas auxiliares seguem iguais ao comportamento atual.
* `buildItemContext` vira orquestrador pequeno e legivel.

### Prioridade

Alta

### Dependencias

* TASK 1.1
* TASK 1.2

---

# EPIC 6 - SCSS core e adocao consistente

Baseado no smell de "adocao parcial" de `scss/components/core/*` e repeticao em chat.

---

## TASK 6.1 - Padronizar botoes de acao/perigo com mixin core

### Objetivo

Eliminar repeticao de estilos de botoes de icone/deletar em modulos diversos.

### Arquivos a serem LIDOS

* `scss/components/core/_mixins.scss`
* `scss/components/inventory/_index.scss`
* `scss/components/skills/_index.scss`
* `scss/components/advancements/_index.scss`
* `scss/components/item-sheet/_weapon.scss`
* `scss/components/item-sheet/_ability.scss`
* `scss/components/sheet-base/_actions.scss`

### Arquivos a serem MODIFICADOS

* `scss/components/core/_mixins.scss`
* `scss/components/inventory/_index.scss`
* `scss/components/skills/_index.scss`
* `scss/components/advancements/_index.scss`
* `scss/components/item-sheet/_weapon.scss`
* `scss/components/item-sheet/_ability.scss`
* `scss/components/sheet-base/_actions.scss`

### Criterios de Aceite

* Visual permanece igual.
* Classes existentes nao sao removidas nesta etapa.
* Reducao clara de regras duplicadas de botao de acao/perigo.

### Prioridade

Media-Alta

### Dependencias

* Nenhuma

---

## TASK 6.2 - Reduzir repeticao de estrutura de chat card no SCSS

### Objetivo

Extrair blocos comuns de wrapper/header/meta/tags para mixins/placeholders reutilizaveis.

### Arquivos a serem LIDOS

* `scss/components/chat/_index.scss`
* `scss/components/core/_components.scss`
* `scss/components/core/_mixins.scss`

### Arquivos a serem CRIADOS

* `scss/components/core/_chat-card.scss`

### Arquivos a serem MODIFICADOS

* `scss/components/chat/_index.scss`
* `scss/components/core/_components.scss`

### Criterios de Aceite

* Chat cards de check/cast/damage/feat mantem visual atual.
* Sem quebra de estilos em mensagens antigas.
* Repeticao estrutural reduzida de forma mensuravel no arquivo de chat.

### Prioridade

Media

### Dependencias

* TASK 6.1 (recomendado)
* TASK 4.2 (para convergencia com markup final dos cards)

---

# Ordem Recomendada de Execucao

1. TASK 1.1 (utils/tags)
2. TASK 1.2 (normalizers de bonuses)
3. TASK 2.1 (padrao unico de dialogs)
4. TASK 3.1 (data-action router + item helpers)
5. TASK 3.2 (split de actor listeners)
6. TASK 6.1 (mixin de botoes de acao/perigo)
7. TASK 4.1 (chat cards feat/inventory em HBS)
8. TASK 4.2 (chat cards check/damage/cast + hooks)
9. TASK 5.1 (modularizacao de item context)
10. TASK 6.2 (refino final de SCSS de chat)