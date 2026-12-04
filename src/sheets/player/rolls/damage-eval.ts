import type { RollModifier } from "../../actor/config.js";
import { normalizeDamageType, type DamageType } from "../../../abilities/normalizers.js";
import { getAttributeLabel } from "../../actor/helpers.js";
import { localize, normalizeBonusArray } from "../../global-functions/utils.js";
import { collectTagNames } from "../../../utils/tags.js";
import { resolveAppliedModifiers } from "../../../rules/modifiers.js";
import { createModifier, getCustomModifierKindOptions } from "./modifiers.js";

export type DamageTypeId = DamageType;

export type DamageEntry = {
  key?: string;
  label: string;
  formula: string;
  damageType: DamageTypeId;
  checked: boolean;
};

export type DamageModifierEntry = RollModifier & {
  damageType: DamageTypeId;
};

export type DamageDialogData = {
  entries: DamageEntry[];
  modifiers: DamageModifierEntry[];
  criticalMultiplier: number;
};

export type DamageDialogResult = {
  entries: DamageEntry[];
  modifiers: DamageModifierEntry[];
  criticalMultiplier: number;
} | null;

export type DamageTermRoll = {
  entry: DamageEntry;
  total: number;
};

export type DamageRollResult = {
  actor: any;
  item: any;
  sourceLabel: string;
  tags: string[];
  terms: DamageTermRoll[];
  modifiers: DamageModifierEntry[];
  criticalMultiplier: number;
  subtotal: number;
  total: number;
  breakdownValues: number[];
};

const DESTRUCTION_DIE_BY_LEVEL: Record<number, string> = {
  1: "",
  2: "d4",
  3: "d6",
  4: "d8",
  5: "d10",
  6: "d12"
};

export const DAMAGE_TYPE_META: Record<DamageTypeId, { labelKey: string; icon: string; css: string }> = {
  physical: {
    labelKey: "RMRPG.Item.Weapon.DamageType.Physical",
    icon: "fas fa-fist-raised",
    css: "physical"
  },
  elemental: {
    labelKey: "RMRPG.Item.Weapon.DamageType.Elemental",
    icon: "fas fa-fire",
    css: "elemental"
  },
  mental: {
    labelKey: "RMRPG.Item.Weapon.DamageType.Mental",
    icon: "fas fa-brain",
    css: "mental"
  },
  deteriorating: {
    labelKey: "RMRPG.Item.Weapon.DamageType.Deteriorating",
    icon: "fas fa-flask",
    css: "deteriorating"
  },
  none: {
    labelKey: "RMRPG.Item.Weapon.DamageType.None",
    icon: "",
    css: "none"
  }
};

export const toSafeInteger = (value: unknown, fallback = 0) => {
  const parsed = Number(value ?? fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.floor(parsed);
};

export const sanitizeFormula = (value: unknown) => String(value ?? "").trim();

const toEvaluableFormula = (value: string) => {
  const trimmed = sanitizeFormula(value);
  if (!trimmed) return "0";
  if (trimmed.startsWith("+")) return trimmed.slice(1).trim() || "0";
  return trimmed;
};

export const getDamageTypeLabel = (damageType: DamageTypeId) => localize(DAMAGE_TYPE_META[damageType].labelKey);

export const getModifierTypeOptions = () => getCustomModifierKindOptions();

export const getDamageTypeOptions = () =>
  (Object.keys(DAMAGE_TYPE_META) as DamageTypeId[]).map((key) => ({
    value: key,
    label: localize(DAMAGE_TYPE_META[key].labelKey)
  }));

export const buildDamageEntriesFromItem = (actor: any, item: any) => {
  const entries: DamageEntry[] = [];
  const modifiers: DamageModifierEntry[] = [];

  if (!item) {
    return { entries, modifiers };
  }

  if (item.type === "weapon") {
    const rawDamage = item.system?.weapon?.damage ?? {};
    const baseDice = toSafeInteger(rawDamage.base?.dice, 0);
    const baseDie = String(rawDamage.base?.die ?? "d6").trim() || "d6";
    const baseType = normalizeDamageType(rawDamage.base?.type);

    if (baseDice > 0) {
      entries.push({
        key: "base",
        label: localize("RMRPG.Dialogs.Damage.BaseDamage"),
        formula: `${baseDice}${baseDie}`,
        damageType: baseType,
        checked: true
      });
    }

    const bonusEntries = normalizeBonusArray(rawDamage.bonuses);
    bonusEntries.forEach((bonus: any, index: number) => {
      const formula = sanitizeFormula(bonus?.formula);
      if (!formula) return;
      entries.push({
        key: `bonus-${index}`,
        label: localize("RMRPG.Dialogs.Damage.BonusDamage", { index: index + 1 }),
        formula,
        damageType: normalizeDamageType(bonus?.type),
        checked: true
      });
    });

    const attributeKey = String(rawDamage.attribute ?? "none");
    if (attributeKey !== "none") {
      const attributeValue = toSafeInteger(actor?.system?.attributes?.[attributeKey]?.value, 0);
      modifiers.push({
        ...createModifier({
          key: "damage-attribute",
          name: getAttributeLabel(attributeKey),
          kind: "attribute",
          value: attributeValue
        }),
        damageType: baseType
      });
    }
  }

  if (item.type === "ability") {
    const characteristics = Array.isArray(item.system?.ability?.characteristics) ? item.system.ability.characteristics : [];
    const destruction = characteristics.find((entry: any) => String(entry?.id ?? "") === "destruicao");

    const damageConfig = item.system?.abilityConfig?.damage ?? {};
    const useOverride = Boolean(damageConfig.useOverride);
    const overrideFormula = sanitizeFormula(damageConfig.formula);
    const overrideType = normalizeDamageType(damageConfig.type);

    if (useOverride && overrideFormula) {
      entries.push({
        key: "base",
        label: localize("RMRPG.Dialogs.Damage.BaseDamage"),
        formula: overrideFormula,
        damageType: overrideType,
        checked: true
      });
    } else if (destruction) {
      const level = toSafeInteger(destruction.level, 1);
      const die = DESTRUCTION_DIE_BY_LEVEL[level] ?? "";
      const rankBonus = toSafeInteger(actor?.system?.rank?.bonus, 0);
      const diceCount = Math.max(1, rankBonus - 1);
      const formula = die ? `${diceCount}${die}` : "";
      if (formula) {
        entries.push({
          key: "base",
          label: localize("RMRPG.Dialogs.Damage.BaseDamage"),
          formula,
          damageType: normalizeDamageType(destruction.damageType),
          checked: true
        });
      }
    }

    const bonusEntries = normalizeBonusArray(damageConfig.bonuses);
    bonusEntries.forEach((bonus: any, index: number) => {
      const formula = sanitizeFormula(bonus?.formula);
      if (!formula) return;
      entries.push({
        key: `bonus-${index}`,
        label: localize("RMRPG.Dialogs.Damage.BonusDamage", { index: index + 1 }),
        formula,
        damageType: normalizeDamageType(bonus?.type),
        checked: true
      });
    });
  }

  return { entries, modifiers };
};

export const buildFallbackDamageEntries = (formula: string) => {
  const trimmed = sanitizeFormula(formula);
  if (!trimmed) return [];
  return [
    {
      key: "fallback",
      label: localize("RMRPG.Dialogs.Damage.BaseDamage"),
      formula: trimmed,
      damageType: "none" as DamageTypeId,
      checked: true
    }
  ];
};

export const collectCardTags = (item: any) => {
  const rawTags = Array.isArray(item?.system?.tags) ? item.system.tags : [];
  const tags = [
    ...(item ? [localize("RMRPG.Dialogs.Damage.TagAttack")] : []),
    ...collectTagNames(rawTags)
  ];
  return collectTagNames(tags).map((entry) => entry.toUpperCase());
};

export const evaluateDamageTerms = async (entries: DamageEntry[]) => {
  const selectedEntries = entries.filter((entry) => entry.checked);
  const terms: DamageTermRoll[] = [];
  for (const entry of selectedEntries) {
    const roll = await new Roll(toEvaluableFormula(entry.formula)).evaluate();
    terms.push({
      entry,
      total: toSafeInteger(roll.total, 0)
    });
  }
  return terms;
};

export const evaluateDamageRollResult = async (params: {
  actor: any;
  item: any;
  itemName?: string;
  sourceLabel?: string;
  dialogResult: Exclude<DamageDialogResult, null>;
}) => {
  const { actor, item, itemName = "", sourceLabel = "", dialogResult } = params;
  const rolledTerms = await evaluateDamageTerms(dialogResult.entries);
  // Regras de acúmulo por tipo: modificadores do mesmo tipo não somam (livro, Cap. 5).
  const appliedFlags = resolveAppliedModifiers(dialogResult.modifiers);
  const selectedModifiers = dialogResult.modifiers
    .filter((modifier, index) => modifier.checked && appliedFlags[index])
    .map((entry) => ({ ...entry }));
  const modifierTotal = selectedModifiers.reduce((sum, modifier) => sum + toSafeInteger(modifier.value, 0), 0);
  const subtotal = rolledTerms.reduce((sum, term) => sum + term.total, 0) + modifierTotal;
  const safeMultiplier = Number.isFinite(Number(dialogResult.criticalMultiplier)) ? Number(dialogResult.criticalMultiplier) : 1;
  const total = Math.max(0, Math.floor(subtotal * safeMultiplier));
  const breakdownValues = [
    ...rolledTerms.map((term) => term.total),
    ...selectedModifiers.map((modifier) => toSafeInteger(modifier.value, 0))
  ];

  const result: DamageRollResult = {
    actor,
    item,
    sourceLabel: sourceLabel || itemName || localize("RMRPG.Actor.Actions.Damage"),
    tags: collectCardTags(item),
    terms: rolledTerms,
    modifiers: selectedModifiers,
    criticalMultiplier: safeMultiplier,
    subtotal,
    total,
    breakdownValues
  };

  return result;
};
