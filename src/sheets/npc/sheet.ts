/**
 * Personagem do Narrador. O livro não traz regras próprias de criação de PN: ele usa os números de
 * personagem (atributos, treinamentos, Reiki, ataques, habilidades), sem o que é exclusivo do PJ
 * (Protagonismo, evoluções, Toques Finais, limite de Pontos de Criação e de treinamentos).
 */
export const applyNpcContext = (_sheet: any, context: any) => {
  context.pcOverspent = false;
  context.trainingSummary = { ...(context.trainingSummary ?? {}), over: false };
};

export const bindNpcListeners = (_sheet: any, _html: JQuery) => {
  // Sem ações próprias: as de personagem já cobrem o PN.
};
