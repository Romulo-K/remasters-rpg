import type { RollModifier } from "../sheets/actor/config.js";
import { createModifier } from "../sheets/player/rolls/modifiers.js";
import { resolveAppliedModifiers } from "../rules/modifiers.js";
import {
  attackerBonusesAgainst,
  autoFailsDerived,
  conditionRollModifiers,
  hitsBecomeCritical,
  type RollContext
} from "../rules/condition-effects.js";
import { conditionLabel, readActorConditions } from "./conditions.js";
import { localize } from "../sheets/global-functions/utils.js";

/** Penalidades das condições do ator como modificadores do diálogo de rolagem. */
export const conditionModifiersFor = (actor: any, context: RollContext): RollModifier[] =>
  conditionRollModifiers(readActorConditions(actor), context).map((entry) =>
    createModifier({
      key: `${entry.key}`,
      name: conditionLabel(entry.condition, entry.grade),
      kind: entry.kind,
      value: entry.value,
      checked: !entry.optional
    })
  );

const firstTargetActor = () => {
  const targets = Array.from(game.user?.targets ?? []) as any[];
  return targets[0]?.actor ?? null;
};

/** Bônus de quem ataca um alvo Preso ou Derrubado (corpo a corpo). */
export const targetConditionModifiers = (category: string): RollModifier[] => {
  const target = firstTargetActor();
  if (!target) return [];
  return attackerBonusesAgainst(readActorConditions(target), category).map((entry) =>
    createModifier({
      key: entry.key,
      name: `${localize("RMRPG.Conditions.Target")}: ${conditionLabel(entry.condition, entry.grade)}`,
      kind: entry.kind,
      value: entry.value
    })
  );
};

/** Ataques bem-sucedidos contra um alvo Incapacitado viram sucesso crítico. */
export const targetMakesHitsCritical = () => {
  const target = firstTargetActor();
  return target ? hitsBecomeCritical(readActorConditions(target)) : false;
};

/** Soma das penalidades de condição aplicáveis a um teste sem diálogo (ex.: teste contra CDE). */
export const conditionTotalFor = (actor: any, context: RollContext) => {
  const modifiers = conditionModifiersFor(actor, context).filter((entry) => entry.checked);
  const applied = resolveAppliedModifiers(modifiers);
  const used = modifiers.filter((_entry, index) => applied[index]);
  return {
    total: used.reduce((sum, entry) => sum + Number(entry.value ?? 0), 0),
    tags: used.map((entry) => `${entry.name} ${Number(entry.value) > 0 ? "+" : ""}${entry.value}`)
  };
};

export const autoFailsDerivedTest = (actor: any, derivedKey: string) => autoFailsDerived(readActorConditions(actor), derivedKey);
