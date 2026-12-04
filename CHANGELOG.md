# Changelog

All notable changes to this project are documented in this file.

## [1.6.0-rc.1] - 2026-12-04 — Integração com o Swipe e teste de tela (Etapa 15)

### Added
- **Integração com o Swipe** (opcional; sem ele nada muda), pela API pública dele:
  - O toque duplo no token e o carrossel de personagens do Swipe abrem a ficha do sistema (o Swipe não tem ficha
    própria do Remasters), em tela cheia no modo celular.
  - Com a ficha aberta, o **botão de chat do Swipe** sobe para cima da barra de abas e fica por cima da ficha, junto
    com a gaveta de chat; os botões de dado e macro e os controles rápidos dele saem da frente. Com um diálogo do
    sistema aberto, o botão de chat também sai da frente.
  - O modo celular automático usa a largura de tablet informada pelo Swipe.
- **Teste de tela automático** (`npm run test:layout`): abre fichas (PJ, PN, Aliado, todas as abas), fichas de item,
  diálogos de teste/dano e o cartão de item do chat num Chrome de verdade em 360, 390 e 820 px, em todos os temas
  (e com o CSS do Swipe, se indicado), e falha se algo sair da tela ou se um botão/campo tiver menos de 32 px.
- **Roteiro de teste do celular**: `docs/ROTEIRO-CELULAR.md`.

### Fixed (encontrado pelo teste de tela)
- Barra de status: PP e Iniciativa com largura mínima de toque.
- Celular: barras de HP/Reiki mais altas (os números dentro delas viram alvos de toque), PV temporário, título
  "Cargas de Reiki" (que rola o teste) e a engrenagem do VD com 32 px.

## [1.5.0-rc.1] - 2026-12-04 — Itens, diálogos e chat no celular (Etapa 14)

### Added
- **Fichas de item e de habilidade no celular**: as abas internas (Descrição, Detalhes, Configurações) ficam
  presas no topo ao rolar, dividem a largura (nomes longos quebram linha) e têm área de toque grande;
  **deslizar o dedo** troca de aba; a descrição ganha altura confortável para digitar.
- **Diálogo de teste simplificado** no celular: total da rolagem em destaque no topo ("1d20 +7", atualiza ao
  ligar/desligar), cada modificador vira um cartão (nome, tipo, valor e interruptor) e **tocar no cartão**
  liga/desliga; "Adicionar modificador" fica recolhido e abre com um toque; botão de rolar maior que o Cancelar.
- **Diálogo de dano simplificado** no celular: a soma do dano fica presa no topo, dados e modificadores viram
  cartões que ligam/desligam com um toque, e "Adicionar dado de dano" / "Adicionar modificador" ficam recolhidos.
- **Cartões de chat para toque**: botões com 44 px, "Aplicar dano" em duas colunas com rótulos legíveis, sem o
  efeito de passar o mouse que ficava preso depois do toque.

### Fixed
- Com o **Swipe**, os cartões de chat do sistema perdiam cores (o Swipe pinta de branco todo texto do chat).
  As regras dos cartões agora têm prioridade suficiente para manter as cores de cada tema, sem `!important`.
- O espaçamento extra de letras do Swipe agora é desfeito de fato nas janelas e cartões do sistema.

## [1.4.0-rc.3] - 2026-12-04 — Paletas confortáveis para Heróis e Vilões

### Changed
- Paletas dos temas de quadrinho refeitas com cores que combinam entre si e cansam menos a vista
  (textos com contraste ≥ 6:1, sem branco puro nem preto puro):
  - **Heróis**: papel creme, tinta azul-marinho, cabeçalho de volta ao amarelo em dourado suave com retícula,
    vermelho profundo na aba ativa e no Rank, azul de capa nos botões ("Usar PP" em azul para destacar do
    cabeçalho), faixas vermelho/azul/dourado, Reiki de dourado a pêssego.
  - **Heróis (escuro)**: paleta "uniforme de herói" — azul-marinho, cabeçalho em degradê de azuis, vermelho
    profundo, pêssego de destaque e texto creme; Reiki de pêssego a vermelho.
  - **Vilões**: versão suave do roxo + verde de vilão — ameixa escuro, cabeçalho de lavanda a petróleo,
    verde-água de destaque (aba ativa, nome, chamadas), rosado no lugar do carmim, texto creme; HP em
    verde-água e Reiki de azul a lavanda.

## [1.4.0-rc.2] - 2026-12-04 — Heróis e Vilões no estilo quadrinho americano

### Changed
- Temas **Heróis**, **Heróis (escuro)** e **Vilões** refeitos do zero com estética de quadrinho americano
  (DC/Marvel), mantendo a organização, as medidas e as fontes da ficha padrão e da Punk City (Bebas Neue nos
  títulos e números, Signika no texto). Saíram as legendas inclinadas, a fonte Bangers, os quadros girados, as
  abas em seta e os cantos cortados — o alinhamento agora é idêntico ao da ficha padrão.
- A cara de quadrinho vem só de cor e tinta, sem mudar tamanhos: contorno de tinta e sombra chapada de painel
  nos cartões, retícula (pontos Ben-Day) no fundo e no cabeçalho, chamadas de seção com sublinhado grosso de
  cor de destaque, números com sombra chapada, selos com contorno, faixas de cor no topo dos atributos.
  - **Heróis**: papel claro, cabeçalho azul de capa com retícula, aba ativa e Rank em vermelho, chamadas com
    sublinhado amarelo, faixas vermelho/azul/amarelo.
  - **Heróis (escuro)**: azul-marinho, cabeçalho em degradê de azul, destaques dourados, aba ativa vermelha.
  - **Vilões**: quase preto arroxeado, cabeçalho roxo com retícula verde-ácida, sombra de painel para a
    esquerda, aba ativa verde-ácida, nome em verde-ácido com brilho roxo, faixas roxo/carmim/ácido.
- Novo token `--rm-header-image-size` (tamanho da retícula do cabeçalho), usado nas fichas, no cartão de item do
  chat e na barra de status do celular.

## [1.4.0-rc.1] - 2026-12-04 — Ficha de celular (Etapa 13)

### Added
- **Ficha de celular** para PJ, PN e Aliado (no modo celular):
  - **Abas no rodapé**, como um app, com ícone e rótulo curto; as 8 abas do PJ cabem numa tela de 360 px.
  - **Uma tela por aba**: a aba Principal mostra o cabeçalho e os recursos; as outras mostram só uma
    **barra de status** fixa no topo com nome, HP (com temporário), Reiki, Pontos de Protagonismo, VD e
    Iniciativa. Tocar no HP ou no Reiki abre o ajuste; no PP, o uso de Protagonismo; na Iniciativa, rola.
  - **Deslizar o dedo** para os lados troca de aba (com animação curta; respeita "reduzir movimento"). O gesto
    não é confundido com "voltar página" do navegador.
  - Aba **Rápido**: testes (Iniciativa, atributos secundários, Reiki, comando do Aliado), ataques com Atacar /
    Dano / Dano crítico, habilidades com Conjurar e todos os treinamentos em botões grandes. Cada botão aciona o
    botão original da ficha: regras, diálogos e cartões de chat são os mesmos.
  - **Toque longo** numa linha (item, ataque, ação, vantagem, treinamento, condição) abre um menu que sobe do
    rodapé com as ações dela (enviar ao chat, quantidade, situação, editar, excluir...).

### Changed
- Tema **Heróis (escuro)**: sem detalhes esverdeados. Cabeçalho em degradê de azul-marinho para azul royal,
  luz de fundo azul, ícones dos atributos secundários e PV temporário em azul-claro. Nos dois temas Heróis, o
  selo de categoria das habilidades passou de verde para azul-claro.

## [1.3.0-rc.1] - 2026-12-04 — Modo celular (Etapa 12)

### Added
- **Modo celular** dentro do sistema, sem depender de módulos. Configuração por pessoa **Modo celular**
  (Automático / Sempre ligado / Desligado). No automático liga em celulares e tablets pequenos com tela de toque,
  e também quando o módulo **Swipe** está em modo celular (usa a classe que ele põe na página e o detector
  público dele). Acompanha rotação da tela, redimensionamento e o Swipe ligando/desligando.
- Fichas de personagem e de item abrem em **tela cheia** no modo celular, com uma coluna só e rolagem única;
  as abas ficam presas no topo ao rolar, com ícone e rótulo curto.
- Cabeçalho da ficha reorganizado no celular (retrato e nome em cima; Iniciativa, Movimento e VD numa linha
  inteira). Em tablets (600 px ou mais) volta às três colunas, com atributos em 6 colunas e treinamentos em 2.
- Inventário e lista de habilidades em duas linhas no celular: nome em cima; quantidade, peso, situação,
  Conjurar e botões embaixo.
- Diálogos do sistema centralizados e na largura da tela; as linhas de "adicionar" do diálogo de dano viram
  duas colunas.
- **Toque**: botões e campos com área mínima de 40–44 px, fonte de 16 px nos campos (o iOS não dá mais zoom ao
  tocar) e os controles que só apareciam ao passar o mouse (engrenagens, +/- da quantidade, remover tag,
  ações de vantagem, excluir treinamento, câmera do retrato) ficam sempre visíveis.

### Changed
- Com o Swipe ativo, as regras dele que cortavam a ficha (altura máxima de 90% e rolagem na janela) e o
  espaçamento extra das letras não valem nas janelas do sistema.

## [1.2.0-rc.2] - 2026-12-04 — Tema Vilões

### Added
- Tema **Vilões**, separado dos Heróis, com a paleta vilanesca (quase preto arroxeado, degradê roxo, verde-ácido)
  e forma própria para destoar do herói: legendas invertidas (caixa preta, letra verde-ácido, contorno verde)
  inclinadas para o outro lado e com cantos cortados; cartões com cantos assimétricos e sombra para a esquerda
  com brilho roxo; abas em seta; listras de perigo no topo dos atributos; barras de HP e Reiki com listras
  tóxicas; cabeçalho com listras diagonais e vinheta; nome verde-ácido com brilho roxo; botões que afundam para
  a esquerda.

### Fixed
- O número da Iniciativa no cabeçalho ficava menor que VD e Movimento (a regra de atributo secundário vencia).
- Títulos longos dos cartões da coluna não passam mais por baixo da engrenagem.

## [1.2.0-rc.1] - 2026-12-04 — Regras da casa e ajustes

### Added
- **Várias restrições por habilidade** (regra da casa; o livro permite só uma). Botão "Adicionar restrição" na
  ficha de habilidade: cada restrição adicional tem tipo, avanços, característica alvo, dica do livro e
  descrição, e pode ser removida. Os avanços de todas as restrições se somam na característica escolhida, sem
  passar do máximo dela; Lenta, Ritualística e Nociva valem vindas de qualquer restrição; o cartão de
  conjuração lista todas. Configuração do mundo **Várias restrições por habilidade (regra da casa)**, ligada por
  padrão; desligada, a ficha segue o livro e avisa se a habilidade já tiver restrições adicionais.
- **Excluir treinamentos adicionados**: botão de lixeira em cada treinamento personalizado, com confirmação
  (o tratador já existia, mas nenhum botão o acionava).

### Fixed
- Retrato ao passar o mouse: o ícone de câmera aparecia como um retângulo preto (fonte de ícones inexistente
  no Foundry) e a camada ficava branca nos temas escuros. Agora é o ícone do Font Awesome sobre uma sombra
  escura suave.

### Changed
- Heróis (escuro) um pouco mais saturado (azul, verde-azulado, dourado e vermelho mais vivos), mantendo o tom
  fechado e o contraste (textos ≥ 7,5:1).

## [1.1.0-rc.6] - 2026-12-04 — Etapa 11: Heróis escuro em tom de mangá de herói

### Changed
- Tema escuro dos Heróis volta a se chamar **Heróis (escuro)** e deixa o tom vilanesco: quadrinho/mangá de herói
  em tons fechados e pouco saturados — azul-marinho profundo, verde-azulado de uniforme, vermelho tijolo e
  dourado envelhecido. Cabeçalho em diagonal marinho → verde-azulado com raios dourados suaves, nome dourado
  com contorno preto e sombra vermelho tijolo, legendas douradas, botões azul-herói e aba ativa vermelho tijolo.
  Contraste dos textos ≥ 7,5:1.

## [1.1.0-rc.5] - 2026-12-04 — Etapa 11: acentos, números e tema Vilões

### Fixed
- Acentos (Á, Ê, Õ) e cedilha escapando das legendas dos temas Heróis: espaço interno calculado pela medida real
  dos glifos (sobra de pelo menos 2,5 px dentro da borda).
- Números cortados nas barras de HP e Reiki: as fontes inclinadas passam ~1,5 px da própria largura (+1 px de
  contorno) e o número alinhado à direita era cortado pela borda do campo; agora fica centralizado com sobra.

### Changed
- Tema escuro dos Heróis refeito como **Vilões (Heróis escuro)**: quase preto arroxeado, degradê roxo fechado no
  cabeçalho, verde-ácido como destaque (legendas, rótulos, nome), botões violeta e cores menos saturadas — a
  contraparte sombria do Heróis claro. Textos de 7:1 a 16:1 de contraste. Quem já usava o tema continua nele.

## [1.1.0-rc.4] - 2026-12-04 — Etapa 11: legendas alinhadas

### Fixed
- Títulos dos cartões da coluna lateral nos temas Heróis com letras escapando da caixa amarela: a estrutura
  da coluna zerava o espaçamento da legenda (mesma prioridade, vinha depois). A legenda agora tem seletor mais
  específico, o texto fica reto e só a caixa é inclinada, com folga para acentos e para a inclinação da fonte.
- Métricas fixas das fontes Bangers e Bebas Neue (`ascent-override`/`descent-override`): a altura das linhas é a
  mesma no Windows e no Linux e as maiúsculas ficam centradas.

## [1.1.0-rc.3] - 2026-12-04 — Etapa 11: ajustes finos

### Fixed
- Letras cortadas nos títulos de seção dos temas Heróis (a fonte inclinada passava da caixa) e nos números
  com fontes de impacto (HP, Reiki, atributos, VD/Movimento).
- Ficha de habilidade sem rolagem (nem barra, nem roda do mouse): agora o corpo de toda ficha de item rola
  sozinho, sem depender de alturas em porcentagem.
- Texto em cor de destaque com pouco contraste nos temas escuros (selos de etiqueta, rótulos): passou a usar a
  cor de leitura do tema.

### Changed
- **Cartão de item no chat** redesenhado: cabeçalho com ícone, tipo e categoria; estatísticas da arma (dano com
  atributo e tipo, empunhadura, alcance, munição, perfuração, peso, preço); traços em selos; descrição com cada
  traço em subtítulo destacado. Segue o tema escolhido.
- **Heróis (escuro)** mais heroico e com contraste alto (textos de 7:1 a 17:1): capa com diagonal azul/vermelha,
  raios dourados e linhas de velocidade; nome em amarelo com contorno preto e sombra 3D vermelha; holofote
  dourado no fundo; botões vermelhos, aba ativa dourada, filete dourado nos cartões e rótulos dos números em
  dourado.
- Selos do cabeçalho do item nos temas Heróis com fundo sólido e contorno de tinta, mantendo as cores de
  categoria (verde) e de traço ofensivo (vermelho).

## [1.1.0-rc.2] - 2026-12-04 — Etapa 11: ajustes

### Added
- Tema **Heróis (escuro)**: o mesmo quadrinho numa edição noturna — fundo azul-noite com retícula clara, tinta
  preta, legendas amarelas, abas vermelhas e explosão de ação em vermelho e roxo no cabeçalho.

### Fixed
- Clicar no retrato da ficha voltou a abrir a troca de imagem. A ação nativa `editImage` do Foundry só aceita o
  próprio `<img>`, e o redesenho tinha colocado a ação na moldura. Ao passar o mouse aparece um ícone de câmera.
  Teste novo garante que a troca de imagem fica sempre na imagem (fichas de ator e de item).

### Changed
- Acabamento de quadrinho compartilhado entre as duas versões de Heróis, com as cores em tokens (`--rm-ink`,
  `--rm-pop-*`); tamanho da retícula também virou token (`--rm-bg-size`).

## [1.1.0-rc.1] - 2026-12-04 — Etapa 11: Ficha moderna e temas

### Changed
- **Ficha de ator redesenhada**, com as mesmas funções:
  - Cabeçalho largo com retrato, nome, Rank, Bônus de Rank, tipo e Pontos de Protagonismo, e os números
    consultados a toda hora em destaque: VD, Movimento e Iniciativa.
  - Abas com ícone **e nome** (Principal, Ações, Inventário, Habilidades, Pessoal, Evoluções, Efeitos…).
  - Coluna lateral organizada pela ordem de uso: HP, Reiki, condições, Atributos Secundários (um clique rola),
    Resistências, Recuperação.
  - Os seis atributos numa linha só; treinamentos mais limpos; aba Efeitos em cartões.
  - Em janelas estreitas, as abas mostram só os ícones e os atributos vão para duas linhas.
- "Derivados" passou a se chamar **Atributos Secundários**, como no livro.
- Ficha de item com o mesmo cabeçalho da ficha de ator.
- Organização dos estilos: todas as ~430 cores fixas viraram tokens de tema (`--rm-*`); cada tema só define
  tokens (`scss/themes/`) e a estrutura da ficha fica em `scss/components/sheet-base/_shell.scss`.

### Added
- **Temas**: Claro, **Escuro** (completo: fichas, itens, diálogos e cartões de chat), **Punk City** (refeito, agora
  em toda a ficha, com fonte neon) e o novo tema **Heróis** (estilo quadrinho de super-herói: papel com retícula,
  contorno de tinta, cores primárias, títulos em caixa de legenda, sombras duras e explosão de ação no cabeçalho).
- Configurações **Tema padrão da mesa** (Narrador) e **Seu tema** (cada pessoa), com a opção **Automático**, que
  segue o esquema claro/escuro do Foundry.
- Fontes Bangers e Bebas Neue incluídas no sistema (licença SIL OFL, ver `assets/fonts/OFL.md`).
- Testes dos temas: escolha, migração, classes aplicadas e guardas do SCSS (nenhuma cor fixa fora dos temas;
  todo token usado existe; cada tema redefine as cores principais).

### Removed
- Configuração "Tema Punk City" (liga/desliga). Mundos com ela ligada passam a ter Punk City como tema padrão da
  mesa automaticamente.

## [1.0.0-rc.1] - 2026-12-04 — Etapa 10: Blindagem

Primeira versão candidata: todas as regras do livro das Etapas 1–9 implementadas, com proteções para que
atualizações do Foundry (v14 e o futuro v15) não quebrem o sistema sem aviso.

### Fixed
- Diálogo de dano (e os outros diálogos do sistema) com texto escuro sobre fundo escuro no tema escuro do Foundry:
  os diálogos agora usam o tema claro do sistema por dentro (ou as cores do Punk City, quando ligado).
- Removido código morto que chamava `enrichHTML` de forma síncrona (não funciona desde o v13).

### Changed
- TypeScript em modo estrito (`strict`, `noImplicitOverride`, `noImplicitReturns`, `noUnusedLocals`…).
- A opção `async` deixou de ser passada para `enrichHTML` (obsoleta no v14; tudo já é assíncrono).
- README reescrito em português, com instalação, desenvolvimento e release.

### Added
- ESLint (`npm run lint`) com regras próprias que barram APIs obsoletas do Foundry fora da camada de
  compatibilidade: jQuery/`$`, `Dialog`, `ActorSheet`/`ItemSheet`, `mergeObject` e demais globais antigos,
  `renderChatMessage`, `_onSubmit` e `foundry.appv1`.
- `npm run check`: lint + verificação de tipos + testes, num comando só.
- Teste de varredura de APIs obsoletas no código e nos templates (`{{editor}}`, `{{#select}}`, `data-dtype`,
  `render(true)`, `async: true`, hooks de ficha V1…).
- Teste de integridade do release: caminhos do `system.json`, versão/download/package.json, compêndios
  declarados × gerados, CHANGELOG da versão e todo template/ícone referenciado existindo dentro do zip.
- Roteiro de teste manual completo em `docs/ROTEIRO-DE-TESTE.md`.

## [0.12.0-alpha] - 2026-12-04 — Etapa 9: Compêndios

### Added
- Nove compêndios com o conteúdo do livro, na pasta "Remasters RPG" (subpastas Equipamentos, Personagem e Regras):
  - **Armas** (41): corpo a corpo, à distância, de arremesso e improvisadas, com dano, distância, munição, peso,
    preço e traços estruturados (Especial com o subtipo certo; Energia causa dano elemental). A descrição traz o
    texto de cada traço.
  - **Explosivos** (7), **Equipamentos** (25), **Veículos** (13, com HP, resistência, velocidade, passageiros e carga)
    e **Venenos** (8, com três usos), incluindo as variações de Rank.
  - **Vantagens** (93): Rank e requisito nos campos próprios; ações especiais destacadas com o custo (◆, ⟲, ◇).
  - **Posturas e Golpes Especiais** (24): como Ações com custo (posturas = ação livre; golpes = 1, 2 ou reação).
  - **Efeitos de Categoria** (75): todas as opções das categorias com o custo em PC (Amplificação de Atributo e
    Característica Especial desdobradas por opção) e as 13 condições graduáveis para a categoria Condição.
    Podem ser arrastados direto para uma Habilidade.
  - **Regras** (diários): Condições, Condições Especiais (com tabelas de graus), Aflições, Serviços e Custo de Vida,
    Traços de Armas.
- Preenchimento automático: ao abrir o mundo, o Narrador atualiza os compêndios que mudaram (controle por hash),
  mantendo os mesmos IDs e sem tocar no que o grupo criou dentro deles. Configuração "Reinstalar compêndios do livro"
  para recriar na hora.
- Ícones: 22 ícones próprios (categorias de habilidade, vantagem, postura, golpe, condição, aflição, explosivo,
  veneno, veículo, equipamento e armas), mais os ícones por item que o sistema já tinha (katana, pistola, algemas…).
  Itens novos recebem o ícone do seu tipo.
- Gerador dos compêndios (`npm run build:compendia`, scripts em `scripts/compendia/`) e testes que conferem estrutura,
  modelo de dados, ícones e valores do livro.

## [0.11.0-alpha] - 2026-12-04 — Etapa 8: Fichas de PN e Aliado

### Added
- **Aliado** completo pelo livro (págs. 135–146):
  - Origem (Vantagem 6 PA / Habilidade 4 PA), tipo (Animal, Humanoide, Máquina) com a ficha base: HP, resistência
    igual ao BR, treinamentos do tipo (travados na ficha), características iniciais e golpes.
  - Escolhas iniciais do Animal (sentido e movimento) e golpe principal.
  - As 43 características com custo, requisitos (tipo, origem, Rank, outra característica, sentido, locomoção,
    tamanho), limites de compra e escolhas (Resiliente, Locomoção, Sentido, Golpe Aprimorado/Adicional).
    A janela de compra mostra o motivo quando algo está indisponível; compras inválidas ficam marcadas.
  - Orçamento de PA (+2 por Rank, mais ajuste), distribuição de atributos (4,3,3,2,2,1 + 2 por Rank),
    HP calculado (tipo + 10 por Rank + Durão + 4 a cada 2 evoluções do comandante na origem Vantagem),
    resistências automáticas, movimento 7 com Veloz, cargas de reiki (Básico/Avançado/Mestre).
  - Golpes viram ataques automáticos em Ações → Ataques, com dados extras de Rank (B +1, A +1, S +2) e de
    Golpe Aprimorado; usam o fluxo normal de ataque, dano, PRA, munição e traços.
  - Rank sempre igual ao do comandante (recalculado quando o comandante evolui).
  - Comandar (uma vez por rodada; cartão com duas ações e reações recuperadas), Reevocar (metade do HP),
    aviso de limites de presença (1 aliado de vantagem; evocações ativas até o BR).
  - Aliados não entram na ordem de iniciativa. A 0 HP, o de habilidade se dissipa; o de vantagem com
    Inquebrável entra em Torpor ou foge.
- **PN**: mesmos números de personagem do PJ (treinamentos, Reiki = BR + 1, ataques, habilidades, inventário,
  Vantagens, descanso) e aba Anotações (descrição e notas do Narrador). O livro não traz regras próprias de PN,
  então não há limite de Pontos de Criação nem de treinamentos.
- Tipo do ator traduzido no cabeçalho; Rank editável só onde o livro permite (PN e Aliado sem comandante).
- Testes: regras do Aliado com os três exemplos do livro (Lobo de Caça, Cavaleiro de Cartas, Drone Batedor),
  preparação de PN e Aliado, golpes como armas e renderização da ficha para os três tipos.

### Notes
- Divergências internas do livro, resolvidas pela tabela de regras: HP por Rank do Aliado de vantagem
  (+10, não +8); Golpe Adicional à distância 2d6 (o exemplo do Cavaleiro cita 1d6); Arma Principal da Máquina
  2d8 (o exemplo do Drone cita 2d6).

## [0.10.0-alpha] - 2026-12-04 — Etapa 7: Interface v14

### Changed
- Fichas de personagem e de item em ApplicationV2 (`HandlebarsApplicationMixin` + `ActorSheetV2`/`ItemSheetV2`),
  a interface nativa do v13/v14. Mesmo visual, mesmos templates e mesmas ações da ficha anterior.
- A ficha clássica (V1) continua registrada como alternativa em "Configurar ficha" → "(clássica)", como rede de
  segurança. Ela só é criada se o Foundry ainda tiver o framework V1.
- Diálogos (rolagem, dano, descanso, Protagonismo, Treinamentos, confirmações) passam a usar `DialogV2`.
- Cartões de chat ligados pelo gancho `renderChatMessageHTML` (o `renderChatMessage` com jQuery sai no v15):
  os botões continuam funcionando após recarregar a página.
- As fichas não dependem mais do jQuery do Foundry: um invólucro próprio de DOM (`src/ui/dom.ts`) atende os
  listeners, com verificação de tipos pelo TypeScript.
- Editores de texto rico via `<prose-mirror>` (helper `{{rmrpgEditor}}`), com o texto enriquecido (links e rolagens).
- Abas com controle próprio que guarda a aba ativa entre re-renders.
- Retrato e imagem do item editáveis pela ação nativa `editImage`.
- Ficha sem o tema claro/escuro do Foundry (`themes: null`): mantém as cores do sistema e o tema Punk City.

### Fixed
- Soltar uma Vantagem na área de Vantagens, reordenar listas ou soltar um Efeito de Categoria numa Habilidade
  não cria mais o item em dobro (o drop nativo da ficha não processa de novo o mesmo arraste).
- Mudar o tema Punk City redesenha também as janelas V2.

### Added
- Testes: invólucro de DOM (incluindo delegação de eventos), abas, montagem dos Treinamentos personalizados e
  salvamento de formulário V1/V2.

## [0.9.0-alpha] - 2026-12-04 — Etapa 6: Migração v14 (dados) e sistema 100% em português

### Changed
- Compatível com Foundry VTT v13 e v14 (`compatibility.verified: 14`).
- Modelos de dados (TypeDataModel) substituem o `template.json`, como o v14 exige. Os campos são tolerantes:
  valores estranhos de mundos antigos viram o padrão em vez de invalidar o personagem ou o item.
  `system.json` declara os campos de HTML (`documentTypes.htmlFields`).
- Nenhum uso direto de globais obsoletos: fichas, diálogos, templates, editor de texto, rolagens, chat e UUIDs
  passam por uma camada única de compatibilidade (`src/foundry/compat.ts`).
- Sistema totalmente em português, com os termos do livro: o arquivo de idioma é sempre o pt-BR, mesmo com o
  Foundry em inglês. "Mestre" virou "Narrador", "Perícia" virou "Treinamento", "tags" viraram "etiquetas".
- Tipos de documento traduzidos: Personagem Jogador (PJ), Personagem do Narrador (PN), Aliado, Arma, Habilidade,
  Efeito de Categoria, Vantagem, Ação, Item, Consumível e Diversos.
- Etiquetas internas exibidas em português (arma, habilidade, ação, reação, destruição, área…), sem mudar os
  dados salvos. Botões e dicas que estavam em inglês nos templates foram traduzidos.

### Removed
- `template.json` e o idioma inglês (`lang/en.json`, `lang-src/en`).

### Added
- Testes: modelos de dados idênticos ao antigo `template.json`; toda chave de tradução usada existe; tipos traduzidos;
  nenhum texto fixo em inglês nos templates.

## [0.8.0-alpha] - 2026-12-04 — Etapa 5: Condições e morte

### Added
- As 25 condições do livro (13 com graus e 12 especiais) como efeitos de status: aparecem no HUD e no token, com
  grau 1º–4º, escolha da fonte (tipo de dano, atributo secundário, valor do Drenado) e textos de ajuda.
- Aba Efeitos para todos os tipos de ator: adicionar, subir/descer grau, remover, checar condições e outros efeitos.
  Resumo das condições ativas abaixo do HP.
- Efeitos automáticos:
  - Rolagens: Medo, Cego, Enfurecido (opcional), Derrubado e Desajeitado em ataques; Cego, Medo, Surdo, Dormindo
    e Marcado em testes simples; Atordoado, Medo, Desajeitado e Fadigado em testes de atributo; Surdo na
    iniciativa; Condenado na Checagem de Morte. Seguem a regra de acúmulo por tipo.
  - Contra o alvo: Preso (+2) e Derrubado (+2 corpo a corpo); acerto contra Incapacitado vira sucesso crítico;
    Incapacitado falha automaticamente em Reflexo.
  - Valores: VD (Dormindo 2º+, Desprevenido), movimento (Lentidão, Derrubado, Preso, Sobrecarregado),
    Enfraquecido, Desprotegido (resistência), Drenado (HP máximo).
  - Cura com Apodrecimento (Descanso e Pausa). O Descanso encerra Drenado e Fadigado.
- Turnos automáticos no combate (configuração do mundo, ligada por padrão): Checagem de Morte e Confusão (1d6) no
  início do turno; dano de Efeito Contínuo e uma checagem (1d20, CD 10) por condição com graus no fim do turno.
- Incapacitação e morte: a 0 HP o personagem fica Derrubado e Incapacitado e solta o que empunha; Checagens de Morte
  (CD 10) com marcadores na ficha; 3 sucessos estabilizam, 3 falhas matam (status Morto e derrotado no combate);
  dano enquanto agoniza conta como falha; recuperar HP estabiliza; botão "Recuperar 1 HP" após 30 minutos estável.
- PN relevante (opção na aba Efeitos): faz Checagens de Morte. PNs secundários são derrotados ao chegar a 0 HP.
- Habilidades com a categoria Condição aplicam a condição no alvo que falhar no teste (pelo Mestre quando o jogador
  não é dono do alvo).

## [0.7.0-alpha] - 2026-12-03 — Etapa 4: Habilidades

### Changed
- Condição deixou de ser característica e virou categoria (ocupa espaço de categoria), com grau 1º–4º
  (custo 3/6/12/18 PC, Ranks D/C/B/A), condição infligida e escolha da fonte (ex.: tipo de dano).
- Aprimoramentos não custam mais PC (vêm das evoluções). Limite de 1 por habilidade (2 com a vantagem
  Conjurador Especialista) e aviso para aprimoramentos repetidos ou sem requisito.
- Tempo de conjuração "Automático" (padrão): 1 ação; Área ou Alvos 2+ → 2 ações; opção de categoria pode exigir
  mais; Lenta +1 ação; Ritualística → uma cena; Conjuração Reativa → reação. Ainda dá para escolher manualmente.
- Custo de reiki conforme o livro: 1 Checagem de Reiki (CD 3; Dado de Reiki Aprimorado → CD 2); Conjuração
  Destrutiva +1 checagem; Destruição com Duração (Cena) ou maior consome 1 carga sem checagem; novo custo "em
  carga". A opção "Checagem aprimorada" (fora do livro) foi removida.
- Habilidades em Área não rolam ataque (os alvos fazem teste contra a CDE); Condição exige ataque e depois teste.
- Restrições com avanços limitados a 3.

### Added
- Categorias Condição e Controle; textos de ajuda de todas as categorias.
- Manifestação (material) para habilidades de Criação, com custo cumulativo e aviso quando falta.
- Aprimoramento Habilidade Sutil (+1 no ataque de habilidade).
- Lista de restrições do livro (Avanço 1, 2 e 3) que define os avanços sozinha; "Personalizada" mantém o manual.
  Nociva aplica 10 de dano sem tipo no conjurador.
- Cartão de conjuração com tempo, duração, custo de reiki, CDE, condição infligida e restrição.
- Conjuração Cuidadosa: aliados melhoram um passo no teste. Falha no teste de habilidade com Condição avisa
  no chat qual condição o alvo sofre.
- Dano em área pelo teste de cada alvo: botão "Aplicar pelos testes" no cartão de dano (sucesso crítico 0,
  sucesso ½ — inteiro com Conjuração Destrutiva —, falha ×1, falha catastrófica ×2).
- Ataques de habilidade com Distância oferecem as penalidades de cobertura.
- Habilidades ativas (Duração Cena ou maior) na aba Habilidades, com botão Encerrar; Duração (Dia) ativa reduz
  1 carga máxima de reiki (não acumula).
- Aviso de PC gastos acima do total.
- Migração automática (versão 4): características Condição viram categorias, "1 ação" vira "Automático".

## [0.6.0-alpha] - 2026-12-03 — Etapa 3: Ataques e dano

### Changed
- Atributos de ataque conforme o livro: corpo a corpo usa Coordenação (dano + Corpo); a distância e arremesso usam
  Agilidade (sem atributo no dano); habilidades usam o atributo de conjuração no ataque e no dano. O padrão das armas
  agora é "Automático", com opção de sobrescrever (inclui "Bônus de Rank" para o dano).
- Dano de Destruição soma o atributo de conjuração (Mente, ou Carisma com Conjurador Carismático).
- Sucesso Crítico no ataque: o botão de dano do cartão já rola com dano final ×2 (sem precisar escolher).
- Cartões de dano funcionam depois de recarregar a página e para qualquer usuário; o dano é dividido por tipo.
- Botão "Resistir" passou a se chamar "Absorver (2×BR)" e faz a checagem de reiki do alvo.

### Added
- Traços estruturados nas armas (Automática, Aparar, Alcance, Assassino, Duas Mãos, Energia, Especial, Largo, Leve,
  Mortífero, Oscilante, Perfurante, Versátil, Arremessável) com efeitos automáticos:
  Aparar soma bônus de estado na VD; Leve reduz a P.R.A; Mortífero eleva o dado no crítico; Versátil eleva o dado com
  duas mãos (botão Uma mão/Duas mãos); Energia troca o dano para elemental e soma BR; Assassino oferece +1d4
  (marcado sozinho se o alvo estiver Desprevenido); Oscilante dá +2 após errar; Perfurante ignora resistência;
  Automática gasta 10 munições por +2 de dano.
- P.R.A automática: no seu turno em combate, a partir do 2º ataque aplica −5 (−4 com Leve). Ataques de habilidade
  e reações não contam. Fora de combate continua o botão manual.
- Ataque desarmado (1d4 + Corpo) sempre disponível na aba Ações.
- Munição com contador, consumo por ataque e botão Recarregar; distância efetiva/máxima nas armas a distância.
- Arma improvisada (não soma BR no ataque).
- Modificadores opcionais no ataque a distância: além da distância efetiva (−5) e coberturas (−2/−4/−6).
- Aplicação de dano: resistência por tipo (dano sem tipo não é reduzido), perfuração, HP temporário absorve
  primeiro, Absorver, vários alvos de uma vez e envio ao Mestre quando o jogador não é dono do alvo.
- Migração automática (versão 3) das armas existentes, convertendo tags como "Leve" e "Perfurante 1" em traços.

## [0.5.1-alpha] - 2026-12-03 — Etapa 2.5: Ajustes

### Fixed
- Botões das abas Habilidades, Inventário e da lista de Vantagens não respondiam (Adicionar Habilidade, Conjurar,
  quantidade, status, enviar ao chat, excluir, detalhes). A busca da aba encontrava o link da barra de navegação
  em vez do conteúdo da aba, e o item clicado era lido do contêiner em vez do botão.
- Excluir habilidade pela lista agora funciona (pede confirmação).
- Seleção do atributo de conjuração na aba Habilidades volta a salvar.

### Added
- Opção "Ignorar peso acima da carga" na ficha (aba Inventário) e configuração do mundo "Aplicar regras de carga".
- Teste automático de regressão para os cliques delegados da ficha.

## [0.5.0-alpha] - 2026-12-03 — Etapa 2: Ficha e progressão

### Added
- Evoluções estruturadas: cada evolução tem descrição e benefício (Vantagem, +10 HP ou Aprimoramento).
  A cada quatro evoluções (a cada três no Rank S) a linha pede o aumento de atributo (+1 em dois atributos
  diferentes) e avisa o treinamento novo (até o Rank A).
- Toques Finais (+15 HP, Vantagem ou Aprimoramento) na aba de Evoluções, com resumo de evoluções, ganhos e
  contadores de treinamentos, vantagens e aprimoramentos permitidos x usados.
- Cálculos automáticos do jogador: HP máximo (20 + 5/evolução + 10 por escolha de HP + 15 dos Toques Finais),
  PC (30 + 12/evolução) e Cargas de Reiki (BR + 1). Cada um tem um campo de ajuste para efeitos extras.
- Aumentos de atributo das evoluções somados automaticamente (máximo 10); atributos de jogador limitados a 1–10.
- Aspectos (os 8 do livro) na aba Pessoal e diálogo "Usar PP" com os quatro usos gerais e os dois usos do aspecto.
  "Eu Ainda Posso Lutar!" e "Reacender Chama" aplicam o efeito; "Segunda Chance" aparece como botão nos cartões de
  testes que falharam (rola de novo com dado mínimo 10).
- Descanso, Pausa (até BR por dia) e Meditação na coluna lateral.
- Carga: itens de peso zero contam 1 a cada 5; acima da capacidade o personagem fica Sobrecarregado (−2 em testes
  simples físicos e movimento pela metade); 5 ou mais acima, movimento 0.
- Categoria "Itens Gerais" no inventário (itens desse tipo não apareciam antes).
- Sistema de migração de dados com versão: fichas antigas são convertidas automaticamente ao abrir o mundo (pelo Mestre),
  preservando HP máximo, PC e reiki digitados como ajuste.

### Changed
- Ficha nova começa com 30 PC, 40 créditos, HP 20 e atributos em 1.
- Conjurar habilidade sem cargas de reiki é bloqueado.

## [0.4.0-alpha] - 2026-12-03 — Etapa 1: Testes e rolagens

### Changed (alinhamento com o livro Remasters — Edição Gold Revisada)
- Graus de sucesso: sucesso crítico agora exige 20 natural ou total ≥ CD + 10 (antes CD + 5).
- Falha catastrófica agora ocorre com 1 natural ou total ≤ CD − 10 (antes só 1 natural).
- Modificadores de rolagem passam a ter tipo mecânico (Atributo, Bônus de Rank, Treinamento, Estado,
  Habilidade, Situacional, Sem Tipo). Entre bônus do mesmo tipo vale só o maior, e o mesmo para
  penalidades; penalidades sem tipo sempre acumulam. O diálogo mostra riscados os modificadores ignorados.
  A regra também vale para os modificadores do diálogo de dano.
- Surto de Reiki (Ultrapassar Limites) usa a tabela do livro: D/C +2, B/A +3, S +4, como bônus de habilidade,
  disponível em ataques com arma, ataques de habilidade, testes simples (treinamentos) e testes de atributo.

### Added
- Iniciativa configurada como d20 + Atenção, com desempate por Atenção e PJ antes de PN.
  Rolar Iniciativa pela ficha durante um combate rola no rastreador de combate.
- Testes de atributo (Reflexo, Vigor, Determinação) pela ficha agora abrem o diálogo de modificadores.
- Módulos de regra puros em `src/rules/` (checks, modifiers, reiki, initiative) com testes automáticos (`npm test`).

## [0.2.0-alpha] - 2026-02-19

### Added
- Cast spell workflow for abilities, including:
  - Cast chat card with unified visual style.
  - Action buttons for attack, secondary tests, and damage.
  - Secondary test processing for all selected/targeted tokens.
- Ability item `Additional Settings` tab with cast overrides:
  - Attack attribute/manual bonus/custom bonuses.
  - Secondary attribute and manual CDE.
  - Damage formula/type/custom damage parts.
- Automatic tag sync for ability characteristics:
  - `destruicao` implies `ataque`.
  - `area` and `condicao` tags are auto-maintained.
- Automatic Reiki checks when casting abilities based on `castingCost` and relevant enhancements.
- Default icon for newly created ability items:
  - `systems/remasters-rpg/assets/icons/spiky-explosion.png`

### Changed
- Roll/check/damage/reiki chat cards were unified and polished for consistent layout and behavior.
- Damage flow was expanded with dialog-driven composition, apply/half/double/soak controls, and chat-driven interactions.
- Ability/inventory/action UI interactions were refined for faster workflows and clearer item handling.
- i18n sources were modularized and expanded in EN/PT-BR for the new systems and UI labels.

### Fixed
- Item sheet scroll position now persists after updates.
- Cast secondary button source resolution now supports ID/UUID fallback to avoid silent no-op clicks.
- Chat card styling fixes for cast description and button layout.
- Check outcome rendering and GM target-info secrecy behavior were corrected and improved.

## [0.1.0-alpha.1] - 2026-02-18

### Added
- Initial alpha release package and manifest for Foundry VTT v13.
- Ability sheet characteristic progression overhaul and rank-aware controls.
