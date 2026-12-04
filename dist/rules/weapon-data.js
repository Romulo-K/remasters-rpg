import { AUTO_ATTRIBUTE, defaultAttackAttribute, defaultDamageAttribute, hasTrait, normalizeDie, normalizeTraits, normalizeWeaponCategory, resolveConfiguredAttribute, traitValue } from "./attacks.js";
import { normalizeDamageTypeKey } from "./damage.js";
const toInt = (value, fallback = 0) => {
    const parsed = Number(value ?? fallback);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};
const toArray = (raw) => {
    if (Array.isArray(raw))
        return raw;
    if (raw && typeof raw === "object")
        return Object.values(raw);
    return [];
};
/** Lê `system.weapon` de um item (aceitando dados antigos) e resolve os padrões do livro. */
export const normalizeWeaponData = (rawWeapon) => {
    const weapon = rawWeapon ?? {};
    const category = normalizeWeaponCategory(weapon.category);
    const traits = normalizeTraits(weapon.traits);
    const energy = hasTrait(traits, "energia");
    const hitAttribute = String(weapon.hit?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE;
    const damageAttribute = String(weapon.damage?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE;
    const rawType = normalizeDamageTypeKey(weapon.damage?.base?.type ?? "physical");
    // Energia: dano elemental em vez de físico.
    const damageType = energy && rawType === "physical" ? "elemental" : rawType;
    const ammoMax = Math.max(0, toInt(weapon.ammo?.max, 0));
    const ammoValue = Math.min(ammoMax, Math.max(0, toInt(weapon.ammo?.value, ammoMax)));
    const defaultHit = defaultAttackAttribute(category);
    const defaultDamage = defaultDamageAttribute(category, { energy });
    return {
        category,
        traits,
        defaultHitAttribute: defaultHit,
        defaultDamageAttribute: defaultDamage,
        improvised: Boolean(weapon.improvised),
        grip: weapon.grip === "two" ? "two" : "one",
        hitAttribute,
        damageAttribute,
        resolvedHitAttribute: resolveConfiguredAttribute(hitAttribute, defaultHit),
        resolvedDamageAttribute: resolveConfiguredAttribute(damageAttribute, defaultDamage),
        hitBonuses: toArray(weapon.hit?.bonuses).map((bonus) => ({
            label: String(bonus?.label ?? ""),
            value: toInt(bonus?.value, 0)
        })),
        dice: Math.max(0, toInt(weapon.damage?.base?.dice, 1)),
        die: normalizeDie(weapon.damage?.base?.die),
        damageType,
        damageBonuses: toArray(weapon.damage?.bonuses)
            .map((bonus) => ({ formula: String(bonus?.formula ?? "").trim(), type: normalizeDamageTypeKey(bonus?.type) }))
            .filter((bonus) => bonus.formula),
        ammo: { value: ammoValue, max: ammoMax },
        usesAmmo: ammoMax > 0 && category === "ranged",
        distance: {
            effective: Math.max(0, toInt(weapon.distance?.effective, 0)),
            max: Math.max(0, toInt(weapon.distance?.max, 0))
        },
        piercing: Math.max(0, traitValue(traits, "perfurante")),
        light: hasTrait(traits, "leve"),
        energy
    };
};
