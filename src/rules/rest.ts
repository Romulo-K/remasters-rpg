/**
 * Recuperando-se (livro, Cap. 5): Descanso, Meditação e Pausa.
 */

/** Descanso: recupera HP em d6s iguais ao Vigor (metade em local inapropriado) e todas as cargas de reiki. */
export const restDiceCount = (vigor: number, safeLocation: boolean) => {
  const safe = Math.max(0, Math.floor(Number(vigor) || 0));
  return safeLocation ? safe : Math.floor(safe / 2);
};

/** Pausa: recupera Vigor + BR de HP; até BR pausas por dia. */
export const pauseHealing = (vigor: number, rankBonus: number) =>
  Math.max(0, Math.floor(Number(vigor) || 0) + Math.floor(Number(rankBonus) || 0));

export const maxPausesPerDay = (rankBonus: number) => Math.max(0, Math.floor(Number(rankBonus) || 0));

/** Meditação: recupera uma carga de reiki. */
export const MEDITATION_REIKI = 1;

export const healHp = (current: number, max: number, amount: number) =>
  Math.min(Math.max(0, Math.floor(max)), Math.max(0, Math.floor(current)) + Math.max(0, Math.floor(amount)));
