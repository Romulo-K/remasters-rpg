---
id: TICKET-04
titulo: Consolidar variantes restantes de chat cards em _chat-card.scss
prioridade: Media
estimativa: M
status: todo
depende_de: []
---

### Objetivo

Reduzir ainda mais `scss/components/chat/_index.scss` (963 linhas) migrando os blocos de header/avatar/nome/tags das variantes de card (check/cast/damage/feat) que ainda declaram essas propriedades manualmente, em vez de usar os mixins já existentes em `scss/components/core/_chat-card.scss`.

### Contexto / Por que

O EPIC 6.2 do `code_smells_sprint_v2.md` já criou `scss/components/core/_chat-card.scss` com mixins (`chat-card-header`, `chat-card-avatar`, `chat-card-meta`, `chat-card-name`, `chat-card-user`, `chat-tag-list`, `chat-tag-pill`, `chat-message-reset`) e `chat/_index.scss` já usa alguns deles (`@include c.chat-*` aparece ~38 vezes no arquivo). Mesmo assim o arquivo caiu só de 1159 para 963 linhas — ainda há blocos de propriedades repetidas (ex.: variações manuais de header/avatar entre os cards de check, cast, damage e feat) que não foram migrados para os mixins.

### Arquivos a serem lidos

- `scss/components/chat/_index.scss`
- `scss/components/core/_chat-card.scss`
- `scss/components/core/_mixins.scss`

### Arquivos a serem modificados

- `scss/components/chat/_index.scss` — trocar blocos de propriedades manuais que replicam `chat-card-header`/`chat-card-avatar`/`chat-card-meta`/`chat-card-name`/`chat-card-user`/`chat-tag-list`/`chat-tag-pill` pelos `@include` correspondentes. Se surgir uma variação nova e recorrente (>=3 ocorrências) que não existe em `_chat-card.scss`, promovê-la para um novo mixin lá.

### Criterios de aceite

- Visual idêntico ao atual em todos os cards de chat (check, cast, damage, feat, inventory).
- Nenhuma classe existente é removida (só a implementação interna via mixin muda).
- Redução mensurável de linhas em `chat/_index.scss` (meta: abaixo de 700 linhas).

### Roteiro de desk check

1. Na mesa de teste, gerar um chat card de cada tipo: check simples, cast de ability, aplicação de dano, ativação de feat.
2. Comparar visualmente cada card antes/depois da mudança (mesma fonte, cores, espaçamento, tags).
3. Testar os estados interativos que dependem desses cards (botão de aplicar dano, expandir/colapsar detalhes) para garantir que a estrutura HTML usada pelos listeners não foi afetada.
