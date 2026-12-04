import { RANKS } from "../constants.js";

/** Bônus de habilidade do Surto de Reiki — Ultrapassar Limites (livro, Cap. 5). */
export const SURGE_BONUS_BY_RANK: Record<string, number> = {
  D: 2,
  C: 2,
  B: 3,
  A: 3,
  S: 4
};

export const getSurgeBonus = (rank: unknown) => {
  const key = String(rank ?? "").toUpperCase();
  return SURGE_BONUS_BY_RANK[(RANKS as readonly string[]).includes(key) ? key : "D"];
};

/** Checagem de Reiki: 1d6 contra CD 3 (perde carga com 1 ou 2). */
export const REIKI_CHECK_DC = 3;

export const isReikiCheckFailure = (total: number, dc = REIKI_CHECK_DC) => Math.floor(total) < Math.max(1, Math.floor(dc));
