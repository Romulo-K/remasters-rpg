/**
 * Pontos de Protagonismo e Aspectos (livro, Cap. 1).
 */
export const MAX_PROTAGONISM = 3;
/** Usos gerais de PP disponíveis a todo personagem. */
export const GENERAL_PP_USES = ["stillFight", "secondChance", "adrenaline", "rekindle"];
/** Aspectos e seus dois usos exclusivos de PP. */
export const ASPECTS = ["covarde", "estrategista", "inabalavel", "lider", "protetor", "sabio", "raiva", "estrela"];
export const isAspect = (value) => ASPECTS.includes(value);
/** Segunda Chance: rola novamente; resultado 9 ou menor no dado conta como 10. */
export const SECOND_CHANCE_MIN_DIE = 10;
export const clampProtagonism = (value) => Math.max(0, Math.min(MAX_PROTAGONISM, Math.floor(Number(value) || 0)));
