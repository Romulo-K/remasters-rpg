/**
 * Lista de condições do livro (Cap. 3 — Condições e Condições Especiais).
 * Usada pela categoria Condição das habilidades; a automação dos efeitos fica na Etapa 5.
 */

/** Condições com graus (1º a 4º): podem ser infligidas pela categoria Condição. */
export const GRADED_CONDITIONS = [
  "apodrecimento",
  "atordoado",
  "desprotegido",
  "dormindo",
  "efeito-continuo",
  "enfraquecido",
  "enfurecido",
  "lentidao",
  "marcado",
  "medo",
  "pesado",
  "cego",
  "surdo"
] as const;

/** Condições especiais (sem graus): a categoria Condição não pode infligi-las. */
export const SPECIAL_CONDITIONS = [
  "confusao",
  "derrubado",
  "desajeitado",
  "desprevenido",
  "drenado",
  "invisivel",
  "indetectado",
  "preso",
  "incapacitado",
  "sobrecarregado",
  "fadigado",
  "condenado"
] as const;

export type GradedConditionId = (typeof GRADED_CONDITIONS)[number];
export type SpecialConditionId = (typeof SPECIAL_CONDITIONS)[number];
export type ConditionId = GradedConditionId | SpecialConditionId;

export const MAX_CONDITION_GRADE = 4;

/** Condições cujo efeito depende de uma escolha da fonte (ex.: tipo de dano). */
export const CONDITIONS_WITH_SOURCE_CHOICE: ReadonlySet<string> = new Set(["desprotegido", "efeito-continuo"]);

export const isGradedCondition = (id: unknown): id is GradedConditionId =>
  (GRADED_CONDITIONS as readonly string[]).includes(String(id ?? ""));
