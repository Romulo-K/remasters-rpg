import { Roll } from "../../../foundry/compat.js";
import type { RollModifier } from "../../actor/config.js";
import { normalizeDamageType, type DamageType } from "../../../abilities/normalizers.js";
import { getAttributeLabel } from "../../actor/helpers.js";
import { localize, normalizeBonusArray } from "../../global-functions/utils.js";
import { collectTagNames } from "../../../utils/tags.js";
import { resolveAppliedModifiers } from "../../../rules/modifiers.js";
import { createModifier, getCustomModifierKindOptions } from "./modifiers.js";
import {
  ASSASSIN_EXTRA_DIE,
  AUTOMATIC_DAMAGE_BONUS,
  defaultDamageAttribute,
  hasTrait,
  maxAutomaticUses,
  RANK_BONUS_ATTRIBUTE,
  resolveWeaponDie
} from "../../../rules/attacks.js";
import { normalizeWeaponData } from "../../../rules/weapon-data.js";
import { groupDamageParts, scaleDamageParts, type DamagePart } from "../../../rules/damage.js";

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
  piercing: number;
  automatic: { maxUses: number; damageType: DamageTypeId } | null;
};

export type DamageDialogResult = {
  entries: DamageEntry[];
  modifiers: DamageModifierEntry[];
  criticalMultiplier: number;
  piercing: number;
  automaticUses: number;
  automaticDamageType: DamageTypeId;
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
  /** Dano por tipo, já com o multiplicador de crítico aplicado. */
  parts: DamagePart[];
  piercing: number;
  automaticUses: number;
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

export type DamageBuildOptions = {
  /** O ataque foi um Sucesso Crítico (Mortífero eleva o dado antes de dobrar). */
  critical?: boolean;
  /** Ataque desarmado (sem item): 1d4 + Corpo. */
  unarmed?: boolean;
  /** Algum alvo está Desprevenido (ativa Assassino automaticamente). */
  targetFlatFooted?: boolean;
};

export type DamageBuildResult = {
  entries: DamageEntry[];
  modifiers: DamageModifierEntry[];
  piercing: number;
  automatic: { maxUses: number; damageType: DamageTypeId } | null;
};

const attributeModifier = (actor: any, attributeKey: string, damageType: DamageTypeId): DamageModifierEntry | null => {
  if (!attributeKey || attributeKey === "none") return null;
  const isRank = attributeKey === RANK_BONUS_ATTRIBUTE;
  const value = isRank
    ? toSafeInteger(actor?.system?.rank?.bonus, 0)
    : toSafeInteger(actor?.system?.attributes?.[attributeKey]?.value, 0);
  return {
    ...createModifier({
      key: "damage-attribute",
      name: isRank ? localize("RMRPG.Actor.RankBonus") : getAttributeLabel(attributeKey),
      kind: "attribute",
      value
    }),
    damageType
  };
};

const pushBonusEntries = (entries: DamageEntry[], bonuses: Array<{ formula: string; type: unknown }>) => {
  bonuses.forEach((bonus, index) => {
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
};

const hasPiercingEnhancement = (item: any) =>
  (Array.isArray(item?.system?.ability?.enhancements) ? item.system.ability.enhancements : []).some(
    (entry: any) => String(entry?.id ?? "") === "perfuracao"
  );

export const buildDamageEntriesFromItem = (actor: any, item: any, options: DamageBuildOptions = {}): DamageBuildResult => {
  const entries: DamageEntry[] = [];
  const modifiers: DamageModifierEntry[] = [];
  let piercing = 0;
  let automatic: DamageBuildResult["automatic"] = null;

  if (!item && !options.unarmed) {
    return { entries, modifiers, piercing, automatic };
  }

  if (options.unarmed || item?.type === "weapon") {
    const weapon = options.unarmed
      ? normalizeWeaponData({ category: "melee", damage: { base: { dice: 1, die: "d4", type: "physical" } } })
      : normalizeWeaponData(item.system?.weapon);
    const baseType = weapon.damageType as DamageTypeId;
    const die = resolveWeaponDie({
      die: weapon.die,
      traits: weapon.traits,
      twoHanded: weapon.grip === "two",
      critical: Boolean(options.critical)
    });

    if (weapon.dice > 0) {
      const steps: string[] = [];
      if (weapon.grip === "two" && hasTrait(weapon.traits, "versatil")) steps.push(localize("RMRPG.Attack.Traits.versatil"));
      if (options.critical && hasTrait(weapon.traits, "mortifero")) steps.push(localize("RMRPG.Attack.Traits.mortifero"));
      entries.push({
        key: "base",
        label: steps.length
          ? `${localize("RMRPG.Dialogs.Damage.BaseDamage")} (${steps.join(", ")})`
          : localize("RMRPG.Dialogs.Damage.BaseDamage"),
        formula: `${weapon.dice}${die}`,
        damageType: baseType,
        checked: true
      });
    }

    pushBonusEntries(entries, weapon.damageBonuses);

    // Assassino: +1d4 contra criaturas Desprevenidas (dado extra do ataque, não da arma).
    if (hasTrait(weapon.traits, "assassino")) {
      entries.push({
        key: "assassino",
        label: localize("RMRPG.Attack.AssassinExtra"),
        formula: ASSASSIN_EXTRA_DIE,
        damageType: baseType,
        checked: Boolean(options.targetFlatFooted)
      });
    }

    const attrModifier = attributeModifier(actor, weapon.resolvedDamageAttribute, baseType);
    if (attrModifier) modifiers.push(attrModifier);

    piercing = weapon.piercing;
    if (hasTrait(weapon.traits, "automatica") && weapon.usesAmmo) {
      automatic = { maxUses: maxAutomaticUses(weapon.ammo.value), damageType: baseType };
    }
  }

  if (item?.type === "ability") {
    const characteristics = Array.isArray(item.system?.ability?.characteristics) ? item.system.ability.characteristics : [];
    const destruction = characteristics.find((entry: any) => String(entry?.id ?? "") === "destruicao");

    const damageConfig = item.system?.abilityConfig?.damage ?? {};
    const useOverride = Boolean(damageConfig.useOverride);
    const overrideFormula = sanitizeFormula(damageConfig.formula);
    const overrideType = normalizeDamageType(damageConfig.type);
    let baseType: DamageTypeId = overrideType;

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
      // Destruição: (BR − 1) dados; o modificador de dano é o atributo de conjuração.
      const diceCount = Math.max(1, rankBonus - 1);
      baseType = normalizeDamageType(destruction.damageType);
      if (die) {
        entries.push({
          key: "base",
          label: localize("RMRPG.Dialogs.Damage.BaseDamage"),
          formula: `${diceCount}${die}`,
          damageType: baseType,
          checked: true
        });
      }
    }

    pushBonusEntries(entries, normalizeBonusArray(damageConfig.bonuses));

    if (destruction || (useOverride && overrideFormula)) {
      const castingAttribute = String(actor?.system?.player?.casting?.attribute ?? "mente");
      const attrModifier = attributeModifier(actor, defaultDamageAttribute("ability", { castingAttribute }), baseType);
      if (attrModifier) modifiers.push(attrModifier);
    }

    // Perfuração: ignora resistência igual ao Bônus de Rank.
    if (hasPiercingEnhancement(item)) piercing = toSafeInteger(actor?.system?.rank?.bonus, 0);
  }

  return { entries, modifiers, piercing, automatic };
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
  const automaticUses = Math.max(0, toSafeInteger(dialogResult.automaticUses, 0));
  const automaticBonus = automaticUses * AUTOMATIC_DAMAGE_BONUS;
  const modifierTotal = selectedModifiers.reduce((sum, modifier) => sum + toSafeInteger(modifier.value, 0), 0) + automaticBonus;
  const subtotal = rolledTerms.reduce((sum, term) => sum + term.total, 0) + modifierTotal;
  const safeMultiplier = Number.isFinite(Number(dialogResult.criticalMultiplier)) ? Number(dialogResult.criticalMultiplier) : 1;
  const rawParts: DamagePart[] = [
    ...rolledTerms.map((term) => ({ type: term.entry.damageType, amount: term.total })),
    ...selectedModifiers.map((modifier) => ({ type: modifier.damageType, amount: toSafeInteger(modifier.value, 0) })),
    ...(automaticBonus ? [{ type: dialogResult.automaticDamageType, amount: automaticBonus }] : [])
  ];
  // Sucesso Crítico: o dano final é dobrado (antes das resistências do alvo).
  const parts = scaleDamageParts(groupDamageParts(rawParts), safeMultiplier);
  const total = parts.reduce((sum, part) => sum + part.amount, 0);
  const breakdownValues = [
    ...rolledTerms.map((term) => term.total),
    ...selectedModifiers.map((modifier) => toSafeInteger(modifier.value, 0)),
    ...(automaticBonus ? [automaticBonus] : [])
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
    breakdownValues,
    parts,
    piercing: Math.max(0, toSafeInteger(dialogResult.piercing, 0)),
    automaticUses
  };

  return result;
};
