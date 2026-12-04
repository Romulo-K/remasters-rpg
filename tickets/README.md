# Tickets — remasters-rpg

Pasta de tickets de débito técnico do sistema. Substitui os relatórios soltos (`CODE_SMELLS_*.md`, `code_smells_*.md`, `Relatorio.md`) por uma unidade de trabalho rastreável por arquivo.

## Convenção

- `SPRINT-XX.md` — plano de uma sprint: objetivo, ordem de execução recomendada e Definition of Done.
- `TICKET-NN-slug.md` — um ticket por arquivo, com frontmatter:

```yaml
---
id: TICKET-NN
titulo: ...
prioridade: Alta|Media|Baixa
estimativa: P|M|G   # Pequeno / Medio / Grande
status: todo|doing|done
depende_de: [TICKET-XX, ...]
---
```

Corpo do ticket segue sempre as mesmas seções: **Objetivo**, **Contexto / Por que**, **Arquivos a serem lidos/criados/modificados**, **Critérios de aceite**, **Roteiro de desk check**.

Ao concluir um ticket, atualizar o `status` no frontmatter para `done` (não apagar o arquivo — ele fica como histórico).

## Desk check

A seção **Roteiro de desk check** de cada ticket é a lista de passos manuais a rodar no Foundry para validar aquele ticket antes de considerá-lo pronto. Use `scripts/deskcheck.sh` na raiz do repositório para abrir o Foundry direto na mesa de teste e imprimir o roteiro do ticket:

```bash
scripts/deskcheck.sh --ticket 05
```

Ver `scripts/deskcheck.sh --help` para as demais opções.

## Sprint atual

Ver [`SPRINT-03.md`](./SPRINT-03.md). Chamada de "03" porque `CODE_SMELLS_SPRINT.MD` e `code_smells_sprint_v2.md` (na raiz do repo) já cobriram duas rodadas anteriores, ambas concluídas.
