# Roteiro de teste no celular — Remasters RPG

Use este roteiro para conferir o modo celular num aparelho de verdade. Marque cada item; se algo falhar,
anote o aparelho, o navegador, o tema e a aba (um print ajuda muito).

## 0. Preparação

- [ ] Mestre: Foundry atualizado com o sistema na versão nova; mundo aberto.
- [ ] Jogador: entrar pelo navegador do celular (Chrome no Android, Safari no iPhone) com o endereço do Foundry.
- [ ] Testar **com o Swipe ativo** (Configurações → Gerenciar módulos) e depois **sem ele**.
- [ ] Configurações → Configurar opções → Remasters RPG → **Modo celular = Automático**.

## 1. Detecção do modo celular

- [ ] Celular em pé e deitado: a ficha abre em tela cheia nos dois.
- [ ] Virar o celular com a ficha aberta: ela se ajusta sem fechar.
- [ ] Tablet em pé: tela cheia, cabeçalho em três colunas, atributos numa linha só.
- [ ] Computador (Automático): nada muda.
- [ ] **Modo celular = Desligado** no celular: a ficha aparece como no computador.
- [ ] **Modo celular = Sempre ligado** no computador com a janela estreita: aparece a versão de celular.
- [ ] Com o Swipe: ligar/desligar o modo celular dele muda o nosso em seguida.

## 2. Abrindo a ficha

- [ ] Pelo diretório de atores (barra lateral).
- [ ] Com o Swipe: **toque duplo no token** abre a ficha do sistema em tela cheia.
- [ ] Com o Swipe: tocar no retrato do personagem no **carrossel** abre a ficha do sistema.
- [ ] O X do topo fecha a ficha e volta ao mapa.

## 3. Ficha de personagem (PJ, PN e Aliado)

- [ ] Abas no rodapé; todas cabem sem rolar a barra (celular de 360 px ou mais).
- [ ] Aba Principal: cabeçalho, HP, Reiki, atributos secundários, resistências, recuperação, atributos e treinamentos.
- [ ] Nas outras abas: barra de status no topo com nome, HP, Reiki, PP, VD e Iniciativa certos.
- [ ] Barra de status: tocar no HP abre o ajuste de HP; no Reiki, o de Reiki; na Iniciativa, rola; no PP, abre o uso.
- [ ] Deslizar o dedo para a esquerda/direita troca de aba (e não volta a página do navegador).
- [ ] Nenhuma aba corta texto para o lado.
- [ ] Inventário: +/−, situação, editar e excluir aparecem sem "passar o mouse" e respondem ao toque.
- [ ] Segurar o dedo numa linha (item, ataque, vantagem, treinamento, condição) abre o menu de ações; Cancelar fecha.
- [ ] Aba **Rápido**: Atacar, Dano, Conjurar, testes e treinamentos rolam igual aos botões das outras abas.
- [ ] Tocar num campo (nome, HP, anotações): o iPhone **não** dá zoom.

## 4. Fichas de item e de habilidade

- [ ] Abrem em tela cheia; nada sai da tela para o lado.
- [ ] Habilidade: abas Descrição/Detalhes/Configurações presas no topo ao rolar; deslizar o dedo troca de aba.
- [ ] Arma: Descrição e Detalhes funcionam; o campo de descrição tem altura boa para digitar.

## 5. Diálogos

- [ ] Teste de perícia: total no topo ("1d20 +N"), muda ao tocar num modificador; "Adicionar modificador" abre com um toque.
- [ ] Rolar dano: soma no topo; tocar num dado desliga/liga; "Adicionar dado de dano" abre com um toque.
- [ ] Botão de rolar grande; Cancelar fecha.
- [ ] Descanso, Pausa, Meditação, Protagonismo: cabem na tela e os botões são fáceis de tocar.

## 6. Chat

- [ ] Com o Swipe e a ficha aberta: o botão de chat dele aparece acima da barra de abas; abre a gaveta por cima da ficha.
- [ ] Com um diálogo do sistema aberto, o botão de chat sai da frente.
- [ ] Cartões de teste, dano, habilidade e item com as cores do tema (nada branco sobre branco).
- [ ] Botões dos cartões (Rolar dano, Aplicar dano, Metade, Dobro, Absorver) fáceis de tocar.

## 7. Temas

Repetir rapidamente a aba Principal, a Rápido e um diálogo em cada tema: **Claro**, **Escuro**, **Punk City**,
**Heróis**, **Heróis (escuro)** e **Vilões**.

---

## Teste automático de tela (para quem mexe no código)

`npm run test:layout` gera as fichas, diálogos e cartões de chat fora do Foundry e os abre num Chrome de verdade
em 360 px, 390 px (celular) e 820 px (tablet), em todos os temas. Falha se algo sair da tela para o lado ou se
um botão/campo visível tiver menos de 32 px. Opções:

- `CHROME_PATH` — caminho do Chrome/Chromium/Edge (sem ela, usa o Chrome instalado).
- `THEMES=light,hero-dark` — testar só alguns temas.
- `SWIPE_STYLES` — pasta `styles` de um Swipe instalado (ex.: `Data/modules/swipe-vtt/styles`) para testar
  também com o CSS dele. O CSS do Swipe não é copiado para este repositório.
- `KEEP=1` — mantém as páginas geradas para abrir no navegador.
