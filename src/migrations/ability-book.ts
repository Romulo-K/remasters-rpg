import { conditionCategoryCost } from "../rules/ability-rules.js";

export type AbilityMigrationResult = {
  updates: Record<string, unknown>;
  /** Graus das antigas "características" Condição, que viram categorias. */
  conditionGrades: number[];
};

/**
 * Migração 4 (Etapa 4): habilidades seguem o livro.
 * - Condição deixa de ser característica e vira categoria (custo 3/6/12/18 pelo grau).
 * - Tempo de conjuração "1 ação" (antigo padrão) vira "Automático".
 * - Custo "Checagem aprimorada" (não existe no livro) vira o padrão.
 * - O alvo dos avanços da restrição acompanha a remoção da característica.
 */
export const migrateAbilityItem = (source: any): AbilityMigrationResult => {
  const result: AbilityMigrationResult = { updates: {}, conditionGrades: [] };
  if (source?.type !== "ability") return result;
  const ability = source.system?.ability ?? {};

  if (!ability.castingTime || ability.castingTime === "1-action") result.updates["system.ability.castingTime"] = "auto";
  if (ability.castingCost === "enhanced-check") result.updates["system.ability.castingCost"] = "default";
  if (typeof ability.manifestation !== "string") result.updates["system.ability.manifestation"] = "";
  if (typeof ability.restrictions?.id !== "string") result.updates["system.ability.restrictions.id"] = "";

  const characteristics: any[] = Array.isArray(ability.characteristics) ? ability.characteristics : [];
  const removedIndexes = characteristics
    .map((entry, index) => (String(entry?.id ?? "") === "condicao" ? index : -1))
    .filter((index) => index >= 0);
  if (!removedIndexes.length) return result;

  result.conditionGrades = removedIndexes.map((index) => Math.min(4, Math.max(1, Math.trunc(Number(characteristics[index]?.level ?? 1)) || 1)));
  result.updates["system.ability.characteristics"] = characteristics.filter((_entry, index) => !removedIndexes.includes(index));

  const rawTarget = ability.restrictions?.advancesTarget;
  const target = rawTarget === "" || rawTarget === null || rawTarget === undefined ? null : Number(rawTarget);
  if (target !== null && Number.isFinite(target)) {
    if (removedIndexes.includes(target)) {
      result.updates["system.ability.restrictions.advancesTarget"] = "";
      result.updates["system.ability.restrictions.advances"] = 0;
    } else {
      const shift = removedIndexes.filter((index) => index < target).length;
      if (shift) result.updates["system.ability.restrictions.advancesTarget"] = target - shift;
    }
  }
  return result;
};

/** Dados da categoria Condição criada a partir da antiga característica. */
export const buildConditionCategoryData = (grade: number, name: string) => ({
  name,
  category: "condicao",
  cost: conditionCategoryCost(grade),
  grade,
  condition: "",
  conditionDetail: "",
  castingActions: 0,
  description: ""
});
