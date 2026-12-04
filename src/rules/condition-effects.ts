/**
 * Efeitos mecânicos das condições (livro, Cap. 3 — Condições; Cap. 6 — Incapacitação e Morte).
 * Regras puras: o resto do sistema lê daqui o que cada condição muda.
 */
import { isGradedCondition, MAX_CONDITION_GRADE, type ConditionId } from "./conditions.js";
import type { DamagePart, DamageTypeKey } from "./damage.js";

export type ActiveCondition = { id: string; grade: number; detail: string };

export type ConditionModifier = {
  key: string;
  /** Condição de origem (para o rótulo). */
  condition: ConditionId;
  grade: number;
  kind: "situational" | "untyped";
  value: number;
  /** Penalidade que depende da situação (ex.: Enfurecido contra quem não é a fonte): vem desmarcada. */
  optional?: boolean;
};

const MENTAL_ATTRIBUTES = new Set(["atencao", "mente", "carisma"]);
const PHYSICAL_ATTRIBUTES = new Set(["corpo", "coordenacao", "agilidade"]);

export const CONDITION_CHECK_DC = 10;
export const DEATH_CHECK_DC = 10;
export const DEATH_CHECKS_TO_RESOLVE = 3;
export const CONTINUOUS_DAMAGE_PER_GRADE = 5;
export const ROTTING_HEAL_REDUCTION_PER_GRADE = 5;
export const DOOMED_DEATH_PENALTY = -2;

const gradeOf = (conditions: ActiveCondition[], id: ConditionId) =>
  conditions.reduce((best, entry) => (entry.id === id ? Math.max(best, Math.max(1, Math.trunc(entry.grade || 1))) : best), 0);
const has = (conditions: ActiveCondition[], id: ConditionId) => conditions.some((entry) => entry.id === id);
const detailOf = (conditions: ActiveCondition[], id: ConditionId) => conditions.find((entry) => entry.id === id)?.detail ?? "";

export const clampGrade = (grade: unknown) => Math.min(MAX_CONDITION_GRADE, Math.max(1, Math.trunc(Number(grade) || 1)));

/* ------------------------------------------------------------------ */
/* Modificadores de rolagem                                             */
/* ------------------------------------------------------------------ */

export type RollContext =
  | { type: "attack"; category: "melee" | "ranged" | "thrown" | "ability"; ranged?: boolean }
  | { type: "skill"; attribute: string; skillKey: string }
  | { type: "derived"; derivedKey: string }
  | { type: "initiative" }
  | { type: "death" };

const mod = (condition: ConditionId, grade: number, value: number, kind: ConditionModifier["kind"] = "situational", optional = false): ConditionModifier => ({
  key: `condition-${condition}`,
  condition,
  grade,
  kind,
  value,
  ...(optional ? { optional: true } : {})
});

/** Penalidades das condições do próprio personagem para uma rolagem. */
export const conditionRollModifiers = (conditions: ActiveCondition[], context: RollContext): ConditionModifier[] => {
  const result: ConditionModifier[] = [];
  const g = (id: ConditionId) => gradeOf(conditions, id);

  if (context.type === "attack") {
    const ranged = context.category === "ranged" || context.category === "thrown" || Boolean(context.ranged);
    if (g("medo") >= 1) result.push(mod("medo", g("medo"), -1));
    if (g("cego") >= 3) result.push(mod("cego", g("cego"), -3));
    else if (g("cego") >= 1 && ranged) result.push(mod("cego", g("cego"), -2));
    if (g("enfurecido") >= 1) result.push(mod("enfurecido", g("enfurecido"), -2, "situational", true));
    if (has(conditions, "derrubado") && context.category === "melee") result.push(mod("derrubado", 1, -2));
    if (has(conditions, "desajeitado")) result.push(mod("desajeitado", 1, -2));
  }

  if (context.type === "skill") {
    if (g("cego") >= 2) result.push(mod("cego", g("cego"), -2));
    if (g("medo") >= 3 && MENTAL_ATTRIBUTES.has(context.attribute)) result.push(mod("medo", g("medo"), -3));
    if (g("surdo") >= 3 && context.attribute === "carisma") result.push(mod("surdo", g("surdo"), -3));
    if (g("dormindo") >= 1 && context.skillKey === "observar") result.push(mod("dormindo", g("dormindo"), -1));
    if (g("marcado") >= 2 && context.skillKey === "furtividade") result.push(mod("marcado", g("marcado"), -2));
  }

  if (context.type === "derived") {
    if (g("atordoado") >= 1 && context.derivedKey === "determinacao") result.push(mod("atordoado", g("atordoado"), -1));
    if (g("medo") >= 2 && context.derivedKey === "determinacao") result.push(mod("medo", g("medo"), -2));
    if (has(conditions, "desajeitado") && context.derivedKey === "reflexo") result.push(mod("desajeitado", 1, -2));
    if (has(conditions, "fadigado")) result.push(mod("fadigado", 1, -2, "untyped"));
  }

  if (context.type === "initiative") {
    if (g("surdo") >= 1) result.push(mod("surdo", g("surdo"), -1));
  }

  if (context.type === "death") {
    if (has(conditions, "condenado")) result.push(mod("condenado", 1, DOOMED_DEATH_PENALTY, "untyped"));
  }

  return result;
};

/** Incapacitado falha automaticamente em testes de Reflexo. */
export const autoFailsDerived = (conditions: ActiveCondition[], derivedKey: string) =>
  derivedKey === "reflexo" && has(conditions, "incapacitado");

/** Bônus para quem ataca uma criatura com estas condições. */
export const attackerBonusesAgainst = (targetConditions: ActiveCondition[], category: string): ConditionModifier[] => {
  const result: ConditionModifier[] = [];
  if (has(targetConditions, "preso")) result.push({ ...mod("preso", 1, 2), key: "target-preso" });
  if (has(targetConditions, "derrubado") && category === "melee") result.push({ ...mod("derrubado", 1, 2), key: "target-derrubado" });
  return result;
};

/** Ataques bem-sucedidos contra um alvo Incapacitado são sucessos críticos. */
export const hitsBecomeCritical = (targetConditions: ActiveCondition[]) => has(targetConditions, "incapacitado");

/* ------------------------------------------------------------------ */
/* Valores derivados                                                    */
/* ------------------------------------------------------------------ */

/** Penalidade situacional na VD (vale a maior): Dormindo 2º+ −2, Desprevenido −2. */
export const defensePenalty = (conditions: ActiveCondition[]) => {
  const penalties: number[] = [];
  if (gradeOf(conditions, "dormindo") >= 2) penalties.push(-2);
  if (has(conditions, "desprevenido")) penalties.push(-2);
  return penalties.length ? Math.min(...penalties) : 0;
};

/** Taxa de movimento com as condições: Lentidão −1, Derrubado → 1, Preso → 0. */
export const conditionMovement = (movement: number, conditions: ActiveCondition[]) => {
  let value = Math.max(0, Number(movement) || 0);
  if (gradeOf(conditions, "lentidao") >= 1) value = Math.max(0, value - 1);
  if (has(conditions, "derrubado")) value = Math.min(value, 1);
  if (has(conditions, "preso")) value = 0;
  return value;
};

export const DERIVED_KEYS = ["reflexo", "vigor", "determinacao"] as const;

/** Enfraquecido: o atributo secundário escolhido pela fonte cai pelo grau (mínimo 1). */
export const weakenedReduction = (conditions: ActiveCondition[]) => {
  const grade = gradeOf(conditions, "enfraquecido");
  const target = detailOf(conditions, "enfraquecido");
  if (!grade || !(DERIVED_KEYS as readonly string[]).includes(target)) return null;
  return { key: target as (typeof DERIVED_KEYS)[number], value: grade };
};

export const applyWeakened = (value: number, reduction: number) => Math.max(1, Math.trunc(value) - Math.max(0, reduction));

/** Desprotegido: a resistência do tipo escolhido cai pelo grau (mínimo 0). */
export const exposedReduction = (conditions: ActiveCondition[]) => {
  const grade = gradeOf(conditions, "desprotegido");
  const type = detailOf(conditions, "desprotegido");
  if (!grade || !type) return null;
  return { type, value: grade };
};

/** Drenado: HP máximo reduzido pelo valor da fonte (até um Descanso). */
export const drainedReduction = (conditions: ActiveCondition[]) => {
  if (!has(conditions, "drenado")) return 0;
  const value = Math.trunc(Number(detailOf(conditions, "drenado")) || 0);
  return Math.max(0, value);
};

/** Sobrecarregado como condição tem o mesmo efeito da carga excedida. */
export const isOverloadedByCondition = (conditions: ActiveCondition[]) => has(conditions, "sobrecarregado");

/** Condições que impedem ações e reações. */
export const preventsActions = (conditions: ActiveCondition[]) =>
  has(conditions, "incapacitado") || gradeOf(conditions, "dormindo") >= 3;

/* ------------------------------------------------------------------ */
/* Turno: Efeito Contínuo, checagens e cura                             */
/* ------------------------------------------------------------------ */

/** Efeito Contínuo: 5 de dano por grau, do tipo escolhido pela fonte, no fim do turno. */
export const continuousDamageParts = (conditions: ActiveCondition[]): DamagePart[] => {
  const grade = gradeOf(conditions, "efeito-continuo");
  if (!grade) return [];
  const raw = detailOf(conditions, "efeito-continuo");
  const type = (["physical", "elemental", "mental", "deteriorating"].includes(raw) ? raw : "none") as DamageTypeKey;
  return [{ type, amount: grade * CONTINUOUS_DAMAGE_PER_GRADE }];
};

/** Checagem de condição (1d20, CD 10): sucesso reduz um grau; em 0 a condição termina. */
export const resolveConditionCheck = (grade: number, roll: number) => {
  const success = roll >= CONDITION_CHECK_DC;
  const next = success ? Math.max(0, clampGrade(grade) - 1) : clampGrade(grade);
  return { success, next, ended: next === 0 };
};

/** Só condições com graus fazem checagem; especiais terminam pela fonte. */
export const conditionsToCheck = (conditions: ActiveCondition[]) => conditions.filter((entry) => isGradedCondition(entry.id));

/** Cura sob Apodrecimento: −5/−10/−15; no 4º grau a cura vira dano deteriorante. */
export const applyRotting = (amount: number, conditions: ActiveCondition[]) => {
  const grade = gradeOf(conditions, "apodrecimento");
  const safe = Math.max(0, Math.trunc(amount));
  if (grade >= 4) return { heal: 0, damage: safe };
  return { heal: Math.max(0, safe - grade * ROTTING_HEAL_REDUCTION_PER_GRADE), damage: 0 };
};

/** Mesmo nome: vale o maior grau. */
export const mergeGrade = (current: number | null, incoming: number) => (current ? Math.max(clampGrade(current), clampGrade(incoming)) : clampGrade(incoming));

/* ------------------------------------------------------------------ */
/* Checagens de morte                                                   */
/* ------------------------------------------------------------------ */

export type DeathState = { successes: number; failures: number; stable: boolean; dead: boolean };

export const emptyDeathState = (): DeathState => ({ successes: 0, failures: 0, stable: false, dead: false });

export const normalizeDeathState = (raw: any): DeathState => ({
  successes: Math.min(DEATH_CHECKS_TO_RESOLVE, Math.max(0, Math.trunc(Number(raw?.successes) || 0))),
  failures: Math.min(DEATH_CHECKS_TO_RESOLVE, Math.max(0, Math.trunc(Number(raw?.failures) || 0))),
  stable: Boolean(raw?.stable),
  dead: Boolean(raw?.dead)
});

/**
 * Checagem de Morte (1d20 sem modificadores, CD 10; Condenado −2).
 * Três sucessos estabilizam (a contagem volta a 0); três falhas: morte.
 */
export const resolveDeathCheck = (state: DeathState, total: number): DeathState & { success: boolean } => {
  const current = normalizeDeathState(state);
  if (current.dead || current.stable) return { ...current, success: false };
  const success = total >= DEATH_CHECK_DC;
  return applyDeathResult(current, success);
};

export const applyDeathResult = (state: DeathState, success: boolean): DeathState & { success: boolean } => {
  const successes = state.successes + (success ? 1 : 0);
  const failures = state.failures + (success ? 0 : 1);
  if (failures >= DEATH_CHECKS_TO_RESOLVE) return { successes, failures, stable: false, dead: true, success };
  if (successes >= DEATH_CHECKS_TO_RESOLVE) return { successes: 0, failures: 0, stable: true, dead: false, success };
  return { successes, failures, stable: false, dead: false, success };
};

/** Receber dano enquanto faz checagens: falha instantânea. */
export const deathFailureFromDamage = (state: DeathState) => {
  const current = normalizeDeathState(state);
  if (current.dead) return current;
  return applyDeathResult({ ...current, stable: false }, false);
};

/** Quem segue as regras de morte: PJs e PNs relevantes; PNs secundários caem direto. */
export const followsDeathRules = (actorType: string, relevant: boolean) => actorType === "player" || relevant;

/** Condições aplicadas ao chegar a 0 HP. */
export const ZERO_HP_CONDITIONS: ConditionId[] = ["derrubado", "incapacitado"];

/** Penalidade em testes simples físicos por estar sobrecarregado (reaproveita a regra de carga). */
export const isPhysicalAttribute = (attribute: string) => PHYSICAL_ATTRIBUTES.has(attribute);
