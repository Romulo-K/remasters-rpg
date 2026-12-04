/**
 * Recuperando-se (livro, Cap. 5): Descanso, Meditação e Pausa.
 */
/** Descanso: recupera HP em d6s iguais ao Vigor (metade em local inapropriado) e todas as cargas de reiki. */
export const restDiceCount = (vigor, safeLocation) => {
    const safe = Math.max(0, Math.floor(Number(vigor) || 0));
    return safeLocation ? safe : Math.floor(safe / 2);
};
/** Pausa: recupera Vigor + BR de HP; até BR pausas por dia. */
export const pauseHealing = (vigor, rankBonus) => Math.max(0, Math.floor(Number(vigor) || 0) + Math.floor(Number(rankBonus) || 0));
export const maxPausesPerDay = (rankBonus) => Math.max(0, Math.floor(Number(rankBonus) || 0));
/** Meditação: recupera uma carga de reiki. */
export const MEDITATION_REIKI = 1;
export const healHp = (current, max, amount) => Math.min(Math.max(0, Math.floor(max)), Math.max(0, Math.floor(current)) + Math.max(0, Math.floor(amount)));
