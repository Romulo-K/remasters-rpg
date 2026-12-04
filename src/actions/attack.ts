import type { RollModifier } from "../sheets/actor/config.js";
import { SYSTEM_ID } from "../constants.js";
import { localize } from "../sheets/global-functions/utils.js";
import { getAttributeLabel } from "../sheets/actor/helpers.js";
import { runCheckFlow } from "../sheets/player/rolls/flow.js";
import { createModifier, createSurgeModifier, REIKI_SURGE_MODIFIER_KEY } from "../sheets/player/rolls/modifiers.js";
import {
  BEYOND_EFFECTIVE_RANGE_PENALTY,
  COVER_PENALTIES,
  OSCILLATING_BONUS,
  computePraPenalty,
  countsTowardsPra,
  hasTrait,
  RANK_BONUS_ATTRIBUTE,
  type AttackCategory
} from "../rules/attacks.js";
import { normalizeWeaponData, type NormalizedWeapon } from "../rules/weapon-data.js";
import { conditionModifiersFor, targetConditionModifiers, targetMakesHitsCritical } from "./condition-modifiers.js";

export const PRA_FLAG = "pra";
export const OSCILLATING_FLAG = "oscillating";
/** Identificador do ataque desarmado virtual (não é um item). */
export const UNARMED_ATTACK_ID = "__unarmed__";

/* ------------------------------------------------------------------ */
/* P.R.A automática (controlada por turno no combatente)                */
/* ------------------------------------------------------------------ */

type PraState = { onTurn: boolean; previousAttacks: number; combatant: any; key: string };

const sameActor = (a: any, b: any) => {
  if (!a || !b) return false;
  if (a === b) return true;
  return String(a.uuid ?? "") !== "" && a.uuid === b.uuid;
};

/** Estado do P.R.A do ator: só existe durante o próprio turno em um combate iniciado. */
export const getPraState = (actor: any): PraState => {
  const combat: any = (game as any).combat;
  const empty: PraState = { onTurn: false, previousAttacks: 0, combatant: null, key: "" };
  if (!combat?.started) return empty;
  const combatant = combat.combatant;
  if (!combatant || !sameActor(combatant.actor, actor)) return empty;
  const key = `${combat.id}:${combat.round}:${combat.turn}`;
  const stored = combatant.getFlag?.(SYSTEM_ID, PRA_FLAG);
  const previousAttacks = stored?.key === key ? Math.max(0, Math.trunc(Number(stored.count ?? 0))) : 0;
  return { onTurn: true, previousAttacks, combatant, key };
};

/** Registra um ataque no turno atual (ataques de habilidade não contam). */
export const recordAttackForPra = async (actor: any, category: AttackCategory) => {
  if (!countsTowardsPra(category)) return;
  const state = getPraState(actor);
  if (!state.onTurn || !state.combatant?.isOwner) return;
  try {
    await state.combatant.setFlag(SYSTEM_ID, PRA_FLAG, { key: state.key, count: state.previousAttacks + 1 });
  } catch (error) {
    console.warn(`${SYSTEM_ID} | Não foi possível registrar o P.R.A`, error);
  }
};

/* ------------------------------------------------------------------ */
/* Ataques com armas                                                    */
/* ------------------------------------------------------------------ */

const attributeValue = (actor: any, key: string) => {
  if (key === RANK_BONUS_ATTRIBUTE) return Math.trunc(Number(actor?.system?.rank?.bonus ?? 0));
  return Math.trunc(Number(actor?.system?.attributes?.[key]?.value ?? 0));
};

const attributeLabel = (key: string) => (key === RANK_BONUS_ATTRIBUTE ? localize("RMRPG.Actor.RankBonus") : getAttributeLabel(key));

/** Dados normalizados da arma; `null` = ataque desarmado (1d4 + Corpo). */
export const getAttackWeapon = (item: any | null): NormalizedWeapon => {
  if (!item) {
    return normalizeWeaponData({
      category: "melee",
      damage: { base: { dice: 1, die: "d4", type: "physical" } },
      traits: []
    });
  }
  return normalizeWeaponData(item.system?.weapon);
};

export const buildWeaponAttackModifiers = (
  actor: any,
  item: any | null,
  options: { manualPra?: boolean; isReaction?: boolean } = {}
) => {
  const weapon = getAttackWeapon(item);
  const modifiers: RollModifier[] = [];
  const hitAttr = weapon.resolvedHitAttribute;

  if (hitAttr !== "none") {
    modifiers.push(
      createModifier({ key: "attribute", name: attributeLabel(hitAttr), kind: "attribute", value: attributeValue(actor, hitAttr) })
    );
  }

  // Armas improvisadas não somam o Bônus de Rank (livro, Armas Improvisadas).
  if (!weapon.improvised) {
    modifiers.push(
      createModifier({
        key: "rank-bonus",
        name: localize("RMRPG.Actor.RankBonus"),
        kind: "rank",
        value: Math.trunc(Number(actor?.system?.rank?.bonus ?? 0))
      })
    );
  }

  weapon.hitBonuses.forEach((bonus, index) => {
    modifiers.push(
      createModifier({
        key: `hit-bonus-${index}`,
        name: bonus.label || localize("RMRPG.Dialogs.Roll.BonusFallback", { index: index + 1 }),
        kind: "untyped",
        value: bonus.value,
        checked: bonus.value !== 0
      })
    );
  });

  // P.R.A: automática no próprio turno em combate; manual fora dele.
  const pra = getPraState(actor);
  const praValue = computePraPenalty({
    previousAttacks: pra.onTurn ? pra.previousAttacks : 1,
    category: weapon.category,
    isReaction: options.isReaction,
    light: weapon.light
  });
  if (praValue !== 0) {
    const autoChecked = pra.onTurn ? pra.previousAttacks >= 1 : Boolean(options.manualPra);
    modifiers.push(
      createModifier({
        key: "pra",
        name: localize(weapon.light ? "RMRPG.Attack.PraLight" : "RMRPG.Actor.Actions.PraPenalty"),
        kind: "untyped",
        value: praValue,
        checked: autoChecked
      })
    );
  }

  if (item && hasTrait(weapon.traits, "oscilante")) {
    const ready = Boolean(item.getFlag?.(SYSTEM_ID, OSCILLATING_FLAG));
    modifiers.push(
      createModifier({
        key: "oscilante",
        name: localize("RMRPG.Attack.Oscillating"),
        kind: "situational",
        value: OSCILLATING_BONUS,
        checked: ready
      })
    );
  }

  if (weapon.category !== "melee") {
    modifiers.push(
      createModifier({
        key: "beyond-range",
        name: localize("RMRPG.Attack.BeyondRange"),
        kind: "situational",
        value: BEYOND_EFFECTIVE_RANGE_PENALTY,
        checked: false
      })
    );
    (Object.keys(COVER_PENALTIES) as Array<keyof typeof COVER_PENALTIES>).forEach((cover) => {
      modifiers.push(
        createModifier({
          key: `cover-${cover}`,
          name: localize(`RMRPG.Attack.Cover.${cover}`),
          kind: "situational",
          value: COVER_PENALTIES[cover],
          checked: false
        })
      );
    });
  }

  // Condições do atacante e do alvo (Medo, Cego, Derrubado, Desajeitado; alvo Preso/Derrubado).
  modifiers.push(...conditionModifiersFor(actor, { type: "attack", category: weapon.category }));
  modifiers.push(...targetConditionModifiers(weapon.category));

  modifiers.push(createSurgeModifier(actor));
  return { weapon, modifiers };
};

export const rollWeaponAttack = async (params: {
  actor: any;
  item: any | null;
  sheet?: any;
  manualPra?: boolean;
  isReaction?: boolean;
}) => {
  const { actor, item, sheet, manualPra = false, isReaction = false } = params;
  if (!actor) return null;
  const { weapon, modifiers } = buildWeaponAttackModifiers(actor, item, { manualPra, isReaction });

  if (item && weapon.usesAmmo && weapon.ammo.value < 1) {
    ui.notifications?.warn(localize("RMRPG.Attack.NoAmmo", { name: item.name }));
    return null;
  }

  const label = item ? String(item.name) : localize("RMRPG.Attack.Unarmed");
  const result = await runCheckFlow({
    actor,
    label,
    dialogTitle: localize("RMRPG.Dialogs.Roll.Title", { label }),
    modifiers,
    useTargetDc: true,
    damageButton: {
      formula: "attack",
      itemName: label,
      itemId: item ? String(item.id ?? "") : UNARMED_ATTACK_ID
    },
    attack: {
      category: weapon.category,
      itemId: item ? String(item.id ?? "") : UNARMED_ATTACK_ID
    },
    upgradeSuccessToCritical: targetMakesHitsCritical(),
    reikiSurge: { sheet: sheet ?? { actor }, triggerModifierKey: REIKI_SURGE_MODIFIER_KEY }
  });
  if (!result) return null;

  if (!isReaction) await recordAttackForPra(actor, weapon.category);

  if (item) {
    const updates: Record<string, unknown> = {};
    if (weapon.usesAmmo) updates["system.weapon.ammo.value"] = Math.max(0, weapon.ammo.value - 1);
    if (Object.keys(updates).length) await item.update(updates);

    // Oscilante: errar concede +2 no próximo ataque; acertar zera o bônus.
    if (hasTrait(weapon.traits, "oscilante") && result.outcome) {
      const missed = result.outcome === "failure" || result.outcome === "critical-failure";
      await item.setFlag(SYSTEM_ID, OSCILLATING_FLAG, missed);
    }
  }
  return result;
};

export const reloadWeapon = async (item: any) => {
  if (!item) return;
  const weapon = normalizeWeaponData(item.system?.weapon);
  if (!weapon.ammo.max) return;
  await item.update({ "system.weapon.ammo.value": weapon.ammo.max });
};

export const clearOscillating = async (item: any) => {
  if (item?.getFlag?.(SYSTEM_ID, OSCILLATING_FLAG)) await item.unsetFlag(SYSTEM_ID, OSCILLATING_FLAG);
};
