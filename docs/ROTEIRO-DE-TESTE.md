# Roteiro de teste manual — Remasters RPG 1.6.0-rc.1

Siga na ordem num **mundo novo** e depois repita os blocos 1 e 2 num **mundo antigo** (para conferir a migração).
Deixe o console aberto (F12) o tempo todo: qualquer erro vermelho com `remasters-rpg` é falha, mesmo que a tela
pareça certa. Marque cada item com [x]; anote a versão do Foundry (v13 ou v14) no topo.

Foundry: ______  Data: ______  Testador: ______

---

## 0. Instalação e abertura

- [ ] O sistema aparece como **Remasters RPG 1.6.0-rc.1** em Sistemas de Jogo, sem aviso de compatibilidade.
- [ ] Ao abrir o mundo como Narrador, nenhum erro no console.
- [ ] A barra lateral de compêndios mostra a pasta **Remasters RPG** com Equipamentos, Personagem e Regras.
- [ ] Os 9 compêndios abrem e têm itens (Armas 41, Explosivos 7, Equipamentos 25, Veículos 13, Venenos 8,
      Vantagens 93, Posturas e Golpes 24, Efeitos de Categoria 75, Regras 5).
- [ ] Recarregar a página (F5) não duplica nada nos compêndios.
- [ ] Configurações do sistema: **Automatizar turnos**, **Aplicar regras de carga**, **Tema padrão da mesa**,
      **Seu tema**, **Ocultar o alvo no resultado da rolagem** e **Reinstalar compêndios do livro** aparecem em português.

## 1. Ficha de PJ — criação e progressão

- [ ] Criar ator **Personagem Jogador (PJ)**: começa com HP 20, 30 PC, 40 créditos, atributos em 1.
- [ ] Todas as abas abrem e a aba ativa se mantém depois de editar um campo.
- [ ] Atributos aceitam só 1–10. HP máximo, PC e Cargas de Reiki (BR + 1) recalculam ao adicionar evoluções.
- [ ] Evoluções: escolher Vantagem / +10 HP / Aprimoramento; na 4ª evolução aparece o aumento de atributo.
- [ ] Toques Finais (+15 HP, Vantagem ou Aprimoramento) e os contadores permitidos × usados.
- [ ] Treinamento adicionado: a lixeira pede confirmação e exclui só ele.
- [ ] Aspectos na aba Pessoal; **Usar PP** abre o diálogo com os usos gerais e os do aspecto.
- [ ] Editores de texto (aparência, história, anotações) salvam e mostram links/rolagens enriquecidos.
- [ ] Trocar o retrato pela imagem do cabeçalho.
- [ ] Arrastar uma **Vantagem** do compêndio para a ficha: entra uma vez só (sem duplicar).

## 2. Testes e rolagens

- [ ] Rolar um Treinamento: o diálogo mostra os modificadores; bônus do mesmo tipo não acumulam (aparecem riscados).
- [ ] Modificador personalizado: com e sem nome; valor inválido mostra aviso claro; Enter adiciona.
- [ ] Graus: 20 natural ou CD + 10 → sucesso crítico; 1 natural ou CD − 10 → falha catastrófica.
- [ ] Testes de atributo (Reflexo, Vigor, Determinação) abrem o diálogo.
- [ ] **Segunda Chance** aparece num teste que falhou e rola com dado mínimo 10.
- [ ] Iniciativa pela ficha durante um combate rola no rastreador (d20 + Atenção).

## 3. Ataques e dano

- [ ] Arrastar armas do compêndio (corpo a corpo, a distância, arremesso) — ícone e traços corretos.
- [ ] Ataque corpo a corpo usa Coordenação (dano + Corpo); a distância usa Agilidade.
- [ ] Ataque desarmado (1d4 + Corpo) sempre disponível.
- [ ] P.R.A em combate: −5 a partir do 2º ataque no turno (−4 com Leve).
- [ ] Munição: o contador desce e **Recarregar** funciona.
- [ ] Botão de dano no cartão: o **diálogo de dano tem texto legível** (claro com letras escuras; no Punk City,
      escuro com letras claras). Testar com o Foundry em tema claro **e** escuro.
- [ ] Crítico: o dano já sai ×2.
- [ ] Aplicar dano num alvo: resistência por tipo, perfuração, HP temporário primeiro, **Absorver (2×BR)**.
- [ ] Jogador aplicando dano em alvo que não é dele: o pedido vai ao Narrador.
- [ ] Recarregar a página: os botões dos cartões antigos continuam funcionando.

## 4. Habilidades

- [ ] Criar Habilidade, arrastar **Efeitos de Categoria** do compêndio: custo em PC correto, sem duplicar.
- [ ] Tempo de conjuração Automático (Área → 2 ações; Lenta +1; Reativa → reação).
- [ ] Conjurar: checagem de reiki (CD 3), bloqueio sem cargas, cartão com CDE, duração e custo.
- [ ] Habilidade em Área: sem rolagem de ataque; **Aplicar pelos testes** no cartão de dano.
- [ ] Categoria Condição: alvo que falha recebe a condição (pelo Narrador se o jogador não for dono).
- [ ] Habilidade ativa (Duração Cena+) aparece com **Encerrar**; Duração (Dia) reduz 1 carga máxima.
- [ ] Aviso de PC gastos acima do total.
- [ ] **Adicionar restrição** (regra da casa): duas restrições somam avanços na característica escolhida; Lenta
      em uma restrição adicional soma 1 ação; remover a restrição volta ao normal.
- [ ] Desligar "Várias restrições por habilidade": o botão some e aparece o aviso do livro.

## 5. Condições, combate e morte

- [ ] Aplicar condições pelo HUD do token e pela aba Efeitos; subir/descer grau.
- [ ] Efeitos nas rolagens (ex.: Medo, Cego, Desajeitado) aparecem no diálogo.
- [ ] Início do turno: Checagem de Morte / Confusão; fim do turno: Efeito Contínuo e checagens de grau.
- [ ] 0 HP: Derrubado + Incapacitado; 3 sucessos estabilizam, 3 falhas → Morto e derrotado.
- [ ] PN secundário a 0 HP é derrotado direto; PN relevante faz Checagens de Morte.
- [ ] Descanso / Pausa / Meditação: cura, Apodrecimento, fim de Drenado e Fadigado.

## 6. Inventário e carga

- [ ] Arrastar equipamentos, explosivos, venenos e veículos; ícones próprios.
- [ ] Acima da capacidade → Sobrecarregado; 5+ acima → movimento 0.
- [ ] **Ignorar peso acima da carga** (ficha) e **Aplicar regras de carga** (mundo) desligam o efeito.

## 7. PN

- [ ] Criar **Personagem do Narrador (PN)**: Reiki = BR + 1, ataques, habilidades, inventário, Vantagens.
- [ ] Aba Anotações (descrição e notas) salva.
- [ ] Rank editável.

## 8. Aliado

- [ ] Criar **Aliado**, escolher origem (Vantagem/Habilidade) e tipo (Animal, Humanoide, Máquina).
- [ ] Ligar a um comandante: o Rank acompanha; ao evoluir o comandante, o Aliado atualiza.
- [ ] Comprar características: indisponíveis mostram o motivo; orçamento de PA confere.
- [ ] Golpes aparecem em Ações → Ataques e rolam ataque e dano normalmente.
- [ ] **Comandar** só uma vez por rodada; **Reevocar** volta com metade do HP.
- [ ] Aliado não entra no rastreador de combate.
- [ ] A 0 HP: de habilidade se dissipa; de vantagem com Inquebrável entra em Torpor ou foge.

## 9. Temas e diálogos

Temas **Heróis**, **Heróis (escuro)** e **Vilões**: mesmo alinhamento da ficha padrão (trocar de tema não move nada), títulos sublinhados, retícula no cabeçalho, nenhum texto inclinado. Heróis (escuro): cabeçalho só em azuis.

Para cada tema (**Claro**, **Escuro**, **Punk City**, **Heróis**, **Heróis (escuro)**, **Vilões**) em "Seu tema":
- [ ] Ficha de PJ: todas as abas legíveis, nenhum texto escuro sobre fundo escuro (ou claro sobre claro).
- [ ] Campos (HP, Reiki, atributos, seletores de treinamento) mostram o valor com contraste.
- [ ] Ficha de item (arma, habilidade, vantagem) e ficha de Aliado.
- [ ] Diálogos (rolagem, dano, descanso, Protagonismo, Treinamentos, confirmação de exclusão).
- [ ] Cartões de chat (teste, dano, conjuração, **item/arma enviado ao chat**) e seus botões.
- [ ] Ficha de habilidade, aba Detalhes com várias características: rola com a roda do mouse e mostra a barra.
- [ ] Títulos de seção e números sem letras cortadas (principalmente nos temas Heróis).

Comportamento:
- [ ] Trocar o tema muda fichas e diálogos já abertos, sem recarregar.
- [ ] **Automático**: com o esquema de cores do Foundry escuro a ficha fica escura; com o claro, clara.
- [ ] "Seu tema" = "Padrão da mesa" segue o tema escolhido pelo Narrador; um jogador pode escolher outro só para ele.
- [ ] Mundo que tinha o antigo "Tema Punk City" ligado abre com Punk City como tema padrão da mesa.
- [ ] Janela estreita (redimensionar a ficha): abas só com ícones, nada cortado.
- [ ] Clicar no retrato (ficha e item) abre a troca de imagem; ao passar o mouse aparece a câmera.
- [ ] Ficha clássica: em "Configurar ficha" escolher a versão **(clássica)** — abre e salva sem erro.

## 9a. Modo celular

Roteiro completo do celular (com e sem o Swipe): `docs/ROTEIRO-CELULAR.md`.

No celular (ou no computador, com **Modo celular = Sempre ligado** e a janela do navegador estreita):
- [ ] A ficha de PJ abre em tela cheia; rola de uma vez só com o dedo; as abas ficam presas no topo.
- [ ] Nenhuma aba corta texto para a direita (Principal, Ações, Inventário, Habilidades, Pessoal, Evoluções, Efeitos).
- [ ] Inventário: +/- da quantidade, situação, editar e excluir aparecem sem passar o mouse e respondem ao toque.
- [ ] Habilidades: Conjurar, editar e excluir em cada linha; o atributo de conjuração cabe na tela.
- [ ] Ficha de habilidade (aba Detalhes) e de arma: uma coluna, sem rolar para o lado.
- [ ] Diálogo de dano e de teste: centralizados, botões grandes, tocar num campo não dá zoom (iOS).
- [ ] Virar o celular (deitado/em pé): a ficha se ajusta sem fechar.
- [ ] Fechar a ficha pelo X do topo volta ao mapa.
- [ ] Tablet em pé: cabeçalho em três colunas e atributos numa linha só.
- [ ] Com o **Swipe** ativo: tocar duas vezes num token e abrir pelo carrossel abre a ficha do sistema em tela cheia.
- [ ] Abas no rodapé; fora da Principal, a barra de status no topo mostra HP, Reiki, PP, VD e Iniciativa certos.
- [ ] Tocar no HP/Reiki da barra abre o ajuste; na Iniciativa, rola; no PP, abre o uso de Protagonismo.
- [ ] Deslizar o dedo para a esquerda/direita troca de aba (e não volta a página do navegador).
- [ ] Aba **Rápido**: Atacar, Dano, Conjurar e cada treinamento rolam igual aos botões das outras abas.
- [ ] Segurar o dedo num item do inventário abre o menu; escolher "Editar item" abre a ficha do item.
- [ ] Segurar o dedo num treinamento personalizado mostra "Excluir treinamento"; Cancelar fecha sem fazer nada.
- [ ] Ficha de habilidade: abas presas no topo ao rolar; deslizar o dedo troca Descrição/Detalhes/Configurações.
- [ ] Teste de perícia: o total aparece no topo e muda ao tocar num modificador; "Adicionar modificador" abre com um toque.
- [ ] Rolar dano: a soma fica no topo; tocar num dado o desliga; "Adicionar dado de dano" abre com um toque.
- [ ] Chat (com e sem o Swipe): cartões de teste, dano, habilidade e item com as cores do tema; botões fáceis de tocar.
- [ ] Com **Modo celular = Desligado**, o celular mostra a ficha como no computador.
- [ ] No computador (Automático), nada muda.

## 10. Jogador (segundo navegador ou janela anônima)

- [ ] Logar como jogador dono de um PJ: ficha abre, rolagens e conjuração funcionam.
- [ ] Compêndios aparecem só para leitura.
- [ ] Com **Ocultar o alvo** ligado, o jogador não vê os dados do alvo no resultado.

## 11. Mundo antigo (migração)

- [ ] Abrir um mundo criado em versão anterior: personagens, armas e habilidades convertidos sem erro.
- [ ] HP máximo, PC e reiki digitados antes aparecem como ajuste (valores preservados).
- [ ] Compêndios atualizados para a versão nova (sem duplicatas).

---

**Resultado:** ☐ aprovado ☐ aprovado com ressalvas ☐ reprovado

Problemas encontrados (descreva o passo, o que esperava e o que aconteceu; anexe o log do console):
