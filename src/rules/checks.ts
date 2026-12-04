/**
 * Regras puras de teste (livro, Cap. 5 — "Graus de Sucesso").
 * Este módulo não usa nenhuma API do Foundry, para poder ser testado isoladamente.
 */
export type CheckOutcome = "critical-success" | "success" | "failure" | "critical-failure";

export const OUTCOME_LEVELS: CheckOutcome[] = ["critical-failure", "failure", "success", "critical-success"];

/** Diferença em relação à CD que gera sucesso crítico (CD + 10) ou falha catastrófica (CD − 10). */
export const CRITICAL_MARGIN = 10;

const clampLevel = (value: number) => {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(OUTCOME_LEVELS.length - 1, Math.floor(value)));
};

/**
 * Grau de sucesso base.
 * - Sucesso crítico: 20 natural ou total ≥ CD + 10.
 * - Falha catastrófica: 1 natural ou total ≤ CD − 10.
 */
export const resolveBaseOutcome = (total: number, dc: number, naturalD20: number | null): CheckOutcome => {
  if (naturalD20 === 1) return "critical-failure";
  if (naturalD20 === 20) return "critical-success";
  if (total >= dc + CRITICAL_MARGIN) return "critical-success";
  if (total <= dc - CRITICAL_MARGIN) return "critical-failure";
  if (total >= dc) return "success";
  return "failure";
};

/**
 * Desloca o grau por passos (ex.: Conjuração Cuidadosa). 20 e 1 naturais travam o resultado extremo.
 */
export const applyOutcomeSteps = (
  base: CheckOutcome,
  successSteps: number,
  failureSteps: number,
  naturalD20: number | null
): CheckOutcome => {
  if (naturalD20 === 1 || naturalD20 === 20) return base;
  const up = Number.isFinite(successSteps) ? Math.max(0, Math.floor(successSteps)) : 0;
  const down = Number.isFinite(failureSteps) ? Math.max(0, Math.floor(failureSteps)) : 0;
  const level = OUTCOME_LEVELS.indexOf(base);
  return OUTCOME_LEVELS[clampLevel(level + up - down)];
};

export const resolveCheckOutcome = (params: {
  total: number;
  dc: number;
  naturalD20: number | null;
  successSteps?: number;
  failureSteps?: number;
}): CheckOutcome =>
  applyOutcomeSteps(
    resolveBaseOutcome(params.total, params.dc, params.naturalD20),
    params.successSteps ?? 0,
    params.failureSteps ?? 0,
    params.naturalD20
  );

export const isSuccessOutcome = (outcome: CheckOutcome | null) =>
  outcome === "success" || outcome === "critical-success";
