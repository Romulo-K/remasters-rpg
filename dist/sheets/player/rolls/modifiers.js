import { localize } from "../../global-functions/utils.js";
import { CUSTOM_MODIFIER_KINDS, normalizeModifierKind, resolveAppliedModifiers, sumStackedModifiers } from "../../../rules/modifiers.js";
import { getSurgeBonus } from "../../../rules/reiki.js";
export const MODIFIER_KIND_LABEL_KEYS = {
    attribute: "RMRPG.Dialogs.Roll.Types.Attribute",
    rank: "RMRPG.Dialogs.Roll.Types.Rank",
    training: "RMRPG.Dialogs.Roll.Types.Training",
    state: "RMRPG.Dialogs.Roll.Types.State",
    ability: "RMRPG.Dialogs.Roll.Types.Ability",
    situational: "RMRPG.Dialogs.Roll.Types.Situational",
    untyped: "RMRPG.Dialogs.Roll.Types.Untyped"
};
export const getModifierKindLabel = (kind) => localize(MODIFIER_KIND_LABEL_KEYS[normalizeModifierKind(kind)]);
export const createModifier = (params) => ({
    key: params.key,
    name: params.name,
    kind: params.kind,
    type: getModifierKindLabel(params.kind),
    value: Math.floor(Number(params.value) || 0),
    checked: params.checked ?? true
});
export const getCustomModifierKindOptions = () => CUSTOM_MODIFIER_KINDS.map((kind) => ({ value: kind, label: getModifierKindLabel(kind) }));
export const totalModifiers = (modifiers) => sumStackedModifiers(modifiers);
export const appliedModifierFlags = (modifiers) => resolveAppliedModifiers(modifiers);
export const REIKI_SURGE_MODIFIER_KEY = "reiki-surge";
/** Opção "Surto de Reiki — Ultrapassar Limites", desmarcada por padrão. */
export const createSurgeModifier = (actor) => createModifier({
    key: REIKI_SURGE_MODIFIER_KEY,
    name: localize("RMRPG.Actor.Reiki.SurgeOvercome"),
    kind: "ability",
    value: getSurgeBonus(actor?.system?.rank?.value),
    checked: false
});
