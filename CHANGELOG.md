# Changelog

All notable changes to this project are documented in this file.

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
