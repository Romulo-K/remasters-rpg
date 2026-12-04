# Remasters RPG para Foundry VTT

Sistema do **Remasters RPG — Edição Gold Revisada** para Foundry VTT **v13 e v14**, todo em português e com os
termos do livro (Narrador, Treinamento, PJ/PN, Aliado, Vantagem…).

- Fichas de **PJ**, **PN** e **Aliado** (ApplicationV2, com a ficha clássica como alternativa).
- Testes, ataques, dano, reiki, habilidades com categorias e características, condições, morte, carga,
  progressão e Pontos de Protagonismo, seguindo as regras do livro.
- Temas Claro, Escuro, Punk City, Heróis, Heróis (escuro) e Vilões, escolhidos pela mesa e por cada pessoa.
- Compêndios com o conteúdo do livro: armas, explosivos, equipamentos, veículos, venenos, vantagens, posturas e
  golpes especiais, efeitos de categoria e diários de regras.

## Instalação

Na tela **Sistemas de Jogo → Instalar sistema** do Foundry, use o manifesto:

`https://github.com/Dehrangerz9/remasters-rpg/releases/latest/download/system.json`

Ao abrir um mundo pela primeira vez, o Narrador preenche os compêndios sozinho. Para recriá-los depois, use a
configuração **Reinstalar compêndios do livro**.

## Desenvolvimento

Requer Node.js 20 ou mais novo.

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run build` | Gera `dist/` (TypeScript + SCSS) e `lang/pt-BR.json` |
| `npm test` | Testes automáticos (Vitest) |
| `npm run lint` | ESLint, incluindo as regras contra APIs obsoletas do Foundry |
| `npm run check` | Lint + verificação de tipos + testes (rode antes de cada commit) |
| `npm run test:layout` | Teste de tela do modo celular num Chrome de verdade (celular e tablet, todos os temas) |
| `npm run build:compendia` | Regera os compêndios a partir do texto do livro (Python 3) |
| `npm run watch:ts` / `npm run watch:scss` | Recompila ao salvar |

Organização do código:

- `src/rules/` — regras puras do livro, sem Foundry (é onde ficam a maioria dos testes).
- `src/foundry/compat.ts` — **único** ponto de contato com APIs que mudam entre versões do Foundry.
  O lint e o teste de varredura (`tests/deprecations.test.ts`) recusam APIs obsoletas fora dele.
- `src/actions/`, `src/sheets/`, `src/ui/` — ações, fichas e interface.
- `scss/themes/` — temas: cada um só define tokens (`--rm-*`); os componentes não têm cores fixas
  (o teste `tests/themes.test.ts` garante).
- `lang-src/pt-BR/` — textos, juntados em `lang/pt-BR.json` pelo build.
- `compendia/` — conteúdo dos compêndios (gerado por `scripts/compendia/`).

## Release

1. Atualize a versão no `system.json` e no `package.json` e escreva a entrada no `CHANGELOG.md`
   (o teste de release confere os três).
2. `npm run check`
3. `npm run release:package` — gera `release/v<versão>/system.json` e o zip.
4. Publique os dois arquivos numa release do GitHub com a tag `v<versão>`.

Antes de publicar, siga o roteiro de teste manual em `docs/ROTEIRO-DE-TESTE.md` e, para o celular,
`docs/ROTEIRO-CELULAR.md` (rode também `npm run test:layout`).
