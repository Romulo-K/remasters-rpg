import { normalizeBonusArray } from "../../global-functions/utils.js";
import { AUTO_ATTRIBUTE, SPECIAL_SUBTYPES, VALUED_TRAITS, WEAPON_TRAITS, normalizeTraits } from "../../../rules/attacks.js";
import { normalizeWeaponData } from "../../../rules/weapon-data.js";
/** Converte o mapa enviado pelo formulário (rmrpgTraits.<id>.enabled/value/subtype) em traços. */
export const traitsFromForm = (raw) => {
    const traits = [];
    for (const id of WEAPON_TRAITS) {
        const entry = raw?.[id];
        if (!entry?.enabled)
            continue;
        const value = Math.trunc(Number(entry.value ?? (VALUED_TRAITS.has(id) ? 1 : 0)));
        const subtype = String(entry.subtype ?? "").trim();
        traits.push({ id, value: Number.isFinite(value) ? value : 0, ...(id === "especial" && subtype ? { subtype } : {}) });
    }
    return traits;
};
export const applyWeaponItemContext = (context) => {
    const rawWeapon = context.system.weapon ?? {};
    const normalized = normalizeWeaponData(rawWeapon);
    const traits = normalizeTraits(rawWeapon.traits);
    const traitMap = new Map(traits.map((trait) => [trait.id, trait]));
    context.weapon = {
        category: normalized.category,
        range: rawWeapon.range ?? "melee",
        improvised: normalized.improvised,
        distance: normalized.distance,
        ammo: normalized.ammo,
        showRanged: normalized.category !== "melee",
        showAmmo: normalized.category === "ranged",
        hit: {
            attribute: String(rawWeapon.hit?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE,
            bonuses: normalizeBonusArray(rawWeapon.hit?.bonuses)
        },
        damage: {
            attribute: String(rawWeapon.damage?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE,
            base: {
                dice: Number(rawWeapon.damage?.base?.dice ?? 1),
                die: String(rawWeapon.damage?.base?.die ?? "d6"),
                type: String(rawWeapon.damage?.base?.type ?? "physical")
            },
            bonuses: normalizeBonusArray(rawWeapon.damage?.bonuses)
        }
    };
    const loc = (key) => game.i18n.localize(key);
    context.weaponTraitRows = WEAPON_TRAITS.map((id) => {
        const trait = traitMap.get(id);
        return {
            id,
            label: loc(`RMRPG.Attack.Traits.${id}`),
            hint: loc(`RMRPG.Attack.TraitHints.${id}`),
            enabled: Boolean(trait),
            valued: VALUED_TRAITS.has(id),
            value: trait?.value ?? 1,
            isSpecial: id === "especial",
            subtype: trait?.subtype ?? ""
        };
    });
    context.specialSubtypeOptions = [
        { value: "", label: "—" },
        ...SPECIAL_SUBTYPES.map((value) => ({ value, label: loc(`RMRPG.Attack.SpecialSubtypes.${value}`) }))
    ];
    const autoLabel = loc("RMRPG.Item.Weapon.AutoAttribute");
    context.hitAttributeOptions = [
        { value: AUTO_ATTRIBUTE, label: `${autoLabel} (${loc(`RMRPG.Actor.Attributes.${capitalize(normalized.defaultHitAttribute)}`)})` },
        ...context.attributeOptionsWithNone
    ];
    context.damageAttributeOptions = [
        { value: AUTO_ATTRIBUTE, label: `${autoLabel} (${describeDamageDefault(normalized)})` },
        { value: "rank", label: loc("RMRPG.Actor.RankBonus") },
        ...context.attributeOptionsWithNone
    ];
};
const capitalize = (value) => (value ? `${value[0].toUpperCase()}${value.slice(1)}` : value);
const describeDamageDefault = (weapon) => {
    const key = weapon.defaultDamageAttribute ?? "none";
    if (key === "none")
        return game.i18n.localize("RMRPG.Item.Weapon.NoAttribute");
    if (key === "rank")
        return game.i18n.localize("RMRPG.Actor.RankBonus");
    return game.i18n.localize(`RMRPG.Actor.Attributes.${capitalize(key)}`);
};
