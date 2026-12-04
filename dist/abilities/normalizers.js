import { normalizeBonusArray } from "../sheets/global-functions/utils.js";
export const normalizeDamageType = (value) => {
    const key = String(value ?? "none").trim().toLowerCase();
    if (key === "physical")
        return "physical";
    if (key === "elemental")
        return "elemental";
    if (key === "mental")
        return "mental";
    if (key === "deteriorating")
        return "deteriorating";
    return "none";
};
const normalizeAbilityConfigDamageType = (value) => {
    const raw = String(value ?? "").trim().toLowerCase();
    const normalized = normalizeDamageType(raw);
    if (normalized === "none" && raw !== "none")
        return "physical";
    return normalized;
};
export const normalizeAttackBonusConfig = (raw) => normalizeBonusArray(raw).map((entry) => ({
    label: String(entry?.label ?? "").trim(),
    value: Number.isFinite(Number(entry?.value)) ? Math.floor(Number(entry.value)) : 0
}));
export const normalizeDamageBonusConfig = (raw) => normalizeBonusArray(raw).map((entry) => ({
    formula: String(entry?.formula ?? "").trim(),
    type: normalizeAbilityConfigDamageType(entry?.type)
}));
export const normalizeAbilityConfig = (raw) => {
    const source = raw && typeof raw === "object" ? raw : {};
    const attack = source.attack && typeof source.attack === "object" ? source.attack : {};
    const secondary = source.secondary && typeof source.secondary === "object" ? source.secondary : {};
    const damage = source.damage && typeof source.damage === "object" ? source.damage : {};
    return {
        attack: {
            useOverride: Boolean(attack.useOverride),
            attribute: String(attack.attribute ?? "default") || "default",
            manualBonus: Number.isFinite(Number(attack.manualBonus)) ? Math.floor(Number(attack.manualBonus)) : 0,
            bonuses: normalizeAttackBonusConfig(attack.bonuses)
        },
        secondary: {
            attribute: String(secondary.attribute ?? "vigor") || "vigor",
            manualDcEnabled: Boolean(secondary.manualDcEnabled),
            manualDc: Number.isFinite(Number(secondary.manualDc)) ? Math.floor(Number(secondary.manualDc)) : 10
        },
        damage: {
            useOverride: Boolean(damage.useOverride),
            formula: String(damage.formula ?? "").trim(),
            type: normalizeAbilityConfigDamageType(damage.type),
            bonuses: normalizeDamageBonusConfig(damage.bonuses)
        }
    };
};
