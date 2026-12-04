/**
 * Regras puras de habilidades conforme o livro (Cap. 3 — Criação de Habilidade).
 * Sem APIs do Foundry.
 */
import { isGradedCondition, MAX_CONDITION_GRADE } from "./conditions.js";

type Rank = "D" | "C" | "B" | "A" | "S";
const RANK_ORDER: Rank[] = ["D", "C", "B", "A", "S"];

const toInt = (value: unknown, fallback = 0) => {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

export const rankIndex = (rank: unknown) => {
  const index = RANK_ORDER.indexOf(String(rank ?? "").toUpperCase() as Rank);
  return index < 0 ? null : index;
};

/** O rank do personagem é menor que o exigido? (sem rank conhecido, não bloqueia) */
export const isBelowRank = (actorRank: unknown, required: Rank | null | undefined) => {
  const actor = rankIndex(actorRank);
  const needed = required ? rankIndex(required) : null;
  if (actor === null || needed === null) return false;
  return actor < needed;
};

/* ------------------------------------------------------------------ */
/* Categoria Condição                                                   */
/* ------------------------------------------------------------------ */

/** Custo incremental por grau (cumulativo): 1º 3, 2º +3, 3º +6, 4º +6. */
export const CONDITION_GRADE_STEPS = [3, 3, 6, 6] as const;
export const CONDITION_GRADE_RANKS: Rank[] = ["D", "C", "B", "A"];

export const clampConditionGrade = (grade: unknown) => Math.min(MAX_CONDITION_GRADE, Math.max(1, toInt(grade, 1)));

/** Custo total da categoria Condição no grau escolhido: 3, 6, 12, 18. */
export const conditionCategoryCost = (grade: unknown) => {
  const safe = clampConditionGrade(grade);
  return CONDITION_GRADE_STEPS.slice(0, safe).reduce((sum, value) => sum + value, 0);
};

export const conditionGradeRank = (grade: unknown): Rank => CONDITION_GRADE_RANKS[clampConditionGrade(grade) - 1];

export const normalizeConditionChoice = (value: unknown) => (isGradedCondition(value) ? String(value) : "");

/* ------------------------------------------------------------------ */
/* Manifestação (subcategoria de Criação)                               */
/* ------------------------------------------------------------------ */

export const MANIFESTATION_LEVELS = ["", "elemental", "organico", "solido-natural", "metalicos", "solido-perfeito"] as const;
export type ManifestationId = (typeof MANIFESTATION_LEVELS)[number];
/** Custos cumulativos: Elemental 3, Orgânico +3, Sólido Natural +3, Metálicos +6, Sólido Perfeito +6. */
export const MANIFESTATION_STEPS = [3, 3, 3, 6, 6] as const;

export const normalizeManifestation = (value: unknown): ManifestationId => {
  const raw = String(value ?? "");
  return (MANIFESTATION_LEVELS as readonly string[]).includes(raw) ? (raw as ManifestationId) : "";
};

export const manifestationCost = (value: unknown) => {
  const index = MANIFESTATION_LEVELS.indexOf(normalizeManifestation(value));
  if (index <= 0) return 0;
  return MANIFESTATION_STEPS.slice(0, index).reduce((sum, step) => sum + step, 0);
};

/* ------------------------------------------------------------------ */
/* Restrições                                                           */
/* ------------------------------------------------------------------ */

export const RESTRICTIONS: ReadonlyArray<{ id: string; advance: number }> = [
  { id: "canalizador", advance: 1 },
  { id: "combustivel", advance: 1 },
  { id: "credito", advance: 1 },
  { id: "estilhacamento", advance: 1 },
  { id: "exclusiva", advance: 1 },
  { id: "lenta", advance: 1 },
  { id: "nu", advance: 1 },
  { id: "simbolismo", advance: 1 },
  { id: "sincronizacao", advance: 1 },
  { id: "ambiente", advance: 2 },
  { id: "clima", advance: 2 },
  { id: "exaustiva", advance: 2 },
  { id: "nociva", advance: 2 },
  { id: "ritualistica", advance: 2 },
  { id: "seletiva", advance: 2 },
  { id: "descontrole", advance: 3 },
  { id: "maldicao", advance: 3 },
  { id: "mortal", advance: 3 },
  { id: "sacrificio", advance: 3 }
];
export const CUSTOM_RESTRICTION = "custom";
const RESTRICTION_MAP = new Map(RESTRICTIONS.map((entry) => [entry.id, entry]));

export const normalizeRestrictionId = (value: unknown) => {
  const raw = String(value ?? "");
  if (raw === CUSTOM_RESTRICTION || RESTRICTION_MAP.has(raw)) return raw;
  return "";
};

/** Avanços concedidos pela restrição; personalizada usa o valor manual (0 a 3). */
export const restrictionAdvances = (id: unknown, manual: unknown) => {
  const normalized = normalizeRestrictionId(id);
  if (!normalized) return Math.max(0, Math.min(3, toInt(manual, 0)));
  if (normalized === CUSTOM_RESTRICTION) return Math.max(0, Math.min(3, toInt(manual, 0)));
  return RESTRICTION_MAP.get(normalized)?.advance ?? 0;
};

/** Dano sem tipo sofrido pelo conjurador com a restrição Nociva. */
export const NOXIOUS_SELF_DAMAGE = 10;

/* ------------------------------------------------------------------ */
/* Características e tempo de conjuração                                */
/* ------------------------------------------------------------------ */

export type CharacteristicLike = { id: string; level: number };

export const characteristicLevel = (characteristics: CharacteristicLike[], id: string) =>
  characteristics.find((entry) => entry.id === id)?.level ?? 0;

export const DURATION_LEVEL = { instant: 1, scene: 2, hours: 3, day: 4, permanent: 5 } as const;
export const DISTANCE_MELEE_LEVEL = 1;

export const CASTING_TIME_IDS = ["auto", "1-action", "2-actions", "3-actions", "free", "reaction", "scene"] as const;
export type CastingTimeId = (typeof CASTING_TIME_IDS)[number];

export type ResolvedCastingTime = { id: Exclude<CastingTimeId, "auto">; actions: number; automatic: boolean };

const actionsToId = (actions: number): Exclude<CastingTimeId, "auto"> => {
  if (actions <= 1) return "1-action";
  if (actions === 2) return "2-actions";
  return "3-actions";
};

/**
 * Tempo de conjuração automático:
 * - padrão 1 ação; Área ou Alvos (2)+ → 2 ações;
 * - uma opção de categoria pode listar mais ações (vale o maior);
 * - Lenta: +1 ação; Ritualística: uma cena;
 * - Conjuração Reativa: reação (só se o tempo não passar de 1 ação).
 * Um valor manual diferente de "auto" é respeitado.
 */
export const resolveCastingTime = (params: {
  manual?: unknown;
  characteristics: CharacteristicLike[];
  categoryActions?: number[];
  restrictionId?: unknown;
  /** Todas as restrições (principal + adicionais); somam-se ao restrictionId. */
  restrictionIds?: unknown[];
  enhancements?: string[];
}): ResolvedCastingTime => {
  const manual = String(params.manual ?? "auto");
  if (manual !== "auto" && (CASTING_TIME_IDS as readonly string[]).includes(manual)) {
    const id = manual as Exclude<CastingTimeId, "auto">;
    const actions = id === "2-actions" ? 2 : id === "3-actions" ? 3 : id === "1-action" ? 1 : 0;
    return { id, actions, automatic: false };
  }
  const restrictions = new Set([params.restrictionId, ...(params.restrictionIds ?? [])].map(normalizeRestrictionId));
  if (restrictions.has("ritualistica")) return { id: "scene", actions: 0, automatic: true };

  let actions = 1;
  const hasArea = characteristicLevel(params.characteristics, "area") > 0;
  const targets = characteristicLevel(params.characteristics, "alvos");
  if (hasArea || targets >= 2) actions = 2;
  for (const value of params.categoryActions ?? []) actions = Math.max(actions, toInt(value, 0));
  if (restrictions.has("lenta")) actions += 1;

  if ((params.enhancements ?? []).includes("conjuracao-reativa") && actions <= 1) {
    return { id: "reaction", actions: 1, automatic: true };
  }
  return { id: actionsToId(actions), actions, automatic: true };
};

/* ------------------------------------------------------------------ */
/* Reiki ao conjurar                                                    */
/* ------------------------------------------------------------------ */

export const CASTING_COST_IDS = ["default", "charge", "free"] as const;
export type CastingCostId = (typeof CASTING_COST_IDS)[number];

export const normalizeCastingCost = (value: unknown): CastingCostId => {
  const raw = String(value ?? "");
  if (raw === "charge" || raw === "free") return raw;
  return "default";
};

export type ReikiPlan = { checks: number; charges: number; lossThreshold: number; reason: "check" | "charge" | "duration" | "free" };

/**
 * Custo de reiki ao conjurar:
 * - padrão: 1 Checagem de Reiki (CD 3; Dado de Reiki Aprimorado reduz em 1);
 * - custo em cargas listado: consome 1 carga sem checagem;
 * - Destruição com Duração (Cena) ou maior: consome 1 carga automaticamente;
 * - Conjuração Destrutiva: +1 checagem;
 * - "free": sem custo (uso do Mestre/PNs).
 */
export const resolveReikiPlan = (params: {
  castingCost?: unknown;
  characteristics: CharacteristicLike[];
  enhancements?: string[];
}): ReikiPlan => {
  const enhancements = params.enhancements ?? [];
  const lossThreshold = Math.max(1, 3 - (enhancements.includes("dado-reiki-aprimorado") ? 1 : 0));
  const extraChecks = enhancements.includes("conjuracao-destrutiva") ? 1 : 0;
  const cost = normalizeCastingCost(params.castingCost);
  if (cost === "free") return { checks: 0, charges: 0, lossThreshold, reason: "free" };
  if (cost === "charge") return { checks: extraChecks, charges: 1, lossThreshold, reason: "charge" };
  const hasDestruction = characteristicLevel(params.characteristics, "destruicao") > 0;
  const duration = characteristicLevel(params.characteristics, "duracao");
  if (hasDestruction && duration >= DURATION_LEVEL.scene) {
    return { checks: extraChecks, charges: 1, lossThreshold, reason: "duration" };
  }
  return { checks: 1 + extraChecks, charges: 0, lossThreshold, reason: "check" };
};

/* ------------------------------------------------------------------ */
/* Aprimoramentos                                                       */
/* ------------------------------------------------------------------ */

export const BASE_ENHANCEMENT_SLOTS = 1;
export const SPECIALIST_CASTER_FEAT = "conjurador especialista";

export const enhancementSlots = (hasSpecialistCaster: boolean) => BASE_ENHANCEMENT_SLOTS + (hasSpecialistCaster ? 1 : 0);

export type EnhancementIssue = "duplicate" | "rank" | "casting-time" | "needs-area" | "needs-destruction";

/** Problemas de requisito de cada aprimoramento (livro, Aprimoramentos). */
export const enhancementIssues = (params: {
  id: string;
  index: number;
  enhancements: string[];
  characteristics: CharacteristicLike[];
  actorRank?: unknown;
  baseCastingActions: number;
}): EnhancementIssue[] => {
  const issues: EnhancementIssue[] = [];
  if (params.enhancements.indexOf(params.id) !== params.index) issues.push("duplicate");
  const hasArea = characteristicLevel(params.characteristics, "area") > 0;
  const hasDestruction = characteristicLevel(params.characteristics, "destruicao") > 0;
  if (params.id === "conjuracao-reativa") {
    if (isBelowRank(params.actorRank, "C")) issues.push("rank");
    if (params.baseCastingActions > 1) issues.push("casting-time");
  }
  if ((params.id === "conjuracao-cuidadosa" || params.id === "conjuracao-destrutiva") && !hasArea) issues.push("needs-area");
  if (params.id === "perfuracao" && !hasDestruction) issues.push("needs-destruction");
  return issues;
};

/** Bônus de habilidade no ataque com Habilidade Sutil. */
export const SUBTLE_ATTACK_BONUS = 1;

/* ------------------------------------------------------------------ */
/* Funções da habilidade (ataque, teste, área)                          */
/* ------------------------------------------------------------------ */

export type AbilityFeatures = {
  hasDestruction: boolean;
  hasArea: boolean;
  hasCondition: boolean;
  canAttack: boolean;
  hasSecondary: boolean;
  isRanged: boolean;
  duration: number;
  sustained: boolean;
};

/**
 * - Afetar outra criatura de forma negativa exige Ataque de Habilidade (Destruição, Condição);
 * - habilidades em Área não atacam: os alvos fazem teste contra a CDE;
 * - Condição: teste contra a CDE depois de atingido pelo ataque (um só teste);
 * - Distância além de corpo a corpo conta como ataque à distância.
 */
export const resolveAbilityFeatures = (params: {
  characteristics: CharacteristicLike[];
  categories: string[];
  tags?: string[];
}): AbilityFeatures => {
  const tags = new Set((params.tags ?? []).map((tag) => tag.toLowerCase()));
  const hasDestruction = characteristicLevel(params.characteristics, "destruicao") > 0 || tags.has("destruicao");
  const hasArea = characteristicLevel(params.characteristics, "area") > 0 || tags.has("area");
  const hasCondition =
    params.categories.includes("condicao") || characteristicLevel(params.characteristics, "condicao") > 0 || tags.has("condicao");
  const offensive = hasDestruction || hasCondition || tags.has("ataque");
  const duration = Math.max(1, characteristicLevel(params.characteristics, "duracao") || 1);
  return {
    hasDestruction,
    hasArea,
    hasCondition,
    canAttack: offensive && !hasArea,
    hasSecondary: hasArea || hasCondition,
    isRanged: characteristicLevel(params.characteristics, "distancia") > DISTANCE_MELEE_LEVEL,
    duration,
    sustained: duration >= DURATION_LEVEL.scene
  };
};

export type SaveOutcome = "critical-success" | "success" | "failure" | "critical-failure";

/**
 * Multiplicador de dano de área pelo teste do alvo:
 * Sucesso Crítico 0 · Sucesso ½ (inteiro com Conjuração Destrutiva) · Falha 1 · Falha Catastrófica 2.
 */
export const areaDamageMultiplier = (outcome: SaveOutcome, options: { destructive?: boolean } = {}) => {
  switch (outcome) {
    case "critical-success":
      return 0;
    case "success":
      return options.destructive ? 1 : 0.5;
    case "critical-failure":
      return 2;
    default:
      return 1;
  }
};

/** Duração Dia reduz em 1 as cargas máximas enquanto ativa (várias não acumulam). */
export const dayDurationReikiPenalty = (activeDurations: number[]) =>
  activeDurations.some((duration) => duration === DURATION_LEVEL.day) ? 1 : 0;
