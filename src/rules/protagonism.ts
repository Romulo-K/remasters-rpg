/**
 * Pontos de Protagonismo e Aspectos (livro, Cap. 1).
 */
export const MAX_PROTAGONISM = 3;

/** Usos gerais de PP disponíveis a todo personagem. */
export const GENERAL_PP_USES = ["stillFight", "secondChance", "adrenaline", "rekindle"] as const;
export type GeneralPpUse = (typeof GENERAL_PP_USES)[number];

/** Aspectos e seus dois usos exclusivos de PP. */
export const ASPECTS = ["covarde", "estrategista", "inabalavel", "lider", "protetor", "sabio", "raiva", "estrela"] as const;
export type AspectId = (typeof ASPECTS)[number];

export const isAspect = (value: unknown): value is AspectId => ASPECTS.includes(value as AspectId);

/** Segunda Chance: rola novamente; resultado 9 ou menor no dado conta como 10. */
export const SECOND_CHANCE_MIN_DIE = 10;

export const clampProtagonism = (value: number) => Math.max(0, Math.min(MAX_PROTAGONISM, Math.floor(Number(value) || 0)));
