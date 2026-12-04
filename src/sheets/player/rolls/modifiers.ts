import type { RollModifier } from "../../actor/config.js";
import { localize } from "../../global-functions/utils.js";
import {
  CUSTOM_MODIFIER_KINDS,
  normalizeModifierKind,
  resolveAppliedModifiers,
  sumStackedModifiers,
  type ModifierKind
} from "../../../rules/modifiers.js";
import { getSurgeBonus } from "../../../rules/reiki.js";

export const MODIFIER_KIND_LABEL_KEYS: Record<ModifierKind, string> = {
  attribute: "RMRPG.Dialogs.Roll.Types.Attribute",
  rank: "RMRPG.Dialogs.Roll.Types.Rank",
  training: "RMRPG.Dialogs.Roll.Types.Training",
  state: "RMRPG.Dialogs.Roll.Types.State",
  ability: "RMRPG.Dialogs.Roll.Types.Ability",
  situational: "RMRPG.Dialogs.Roll.Types.Situational",
  untyped: "RMRPG.Dialogs.Roll.Types.Untyped"
};

export const getModifierKindLabel = (kind: unknown) => localize(MODIFIER_KIND_LABEL_KEYS[normalizeModifierKind(kind)]);

export const createModifier = (params: {
  key?: string;
  name: string;
  kind: ModifierKind;
  value: number;
  checked?: boolean;
}): RollModifier => ({
  key: params.key,
  name: params.name,
  kind: params.kind,
  type: getModifierKindLabel(params.kind),
  value: Math.floor(Number(params.value) || 0),
  checked: params.checked ?? true
});

export const getCustomModifierKindOptions = () =>
  CUSTOM_MODIFIER_KINDS.map((kind) => ({ value: kind, label: getModifierKindLabel(kind) }));

export const totalModifiers = (modifiers: RollModifier[]) => sumStackedModifiers(modifiers);

export const appliedModifierFlags = (modifiers: RollModifier[]) => resolveAppliedModifiers(modifiers);

export const REIKI_SURGE_MODIFIER_KEY = "reiki-surge";

/** Opção "Surto de Reiki — Ultrapassar Limites", desmarcada por padrão. */
export const createSurgeModifier = (actor: any): RollModifier =>
  createModifier({
    key: REIKI_SURGE_MODIFIER_KEY,
    name: localize("RMRPG.Actor.Reiki.SurgeOvercome"),
    kind: "ability",
    value: getSurgeBonus(actor?.system?.rank?.value),
    checked: false
  });
