import { normalizeBonusArray } from "../../global-functions/utils.js";
export const applyWeaponItemContext = (context) => {
    const rawWeapon = context.system.weapon ?? {};
    const rawHit = rawWeapon.hit ?? {};
    const rawDamage = rawWeapon.damage ?? {};
    context.weapon = {
        category: rawWeapon.category ?? "melee",
        range: rawWeapon.range ?? "melee",
        hit: {
            attribute: rawHit.attribute ?? "corpo",
            bonuses: normalizeBonusArray(rawHit.bonuses)
        },
        damage: {
            attribute: rawDamage.attribute ?? "none",
            base: {
                dice: Number(rawDamage.base?.dice ?? 1),
                die: String(rawDamage.base?.die ?? "d6"),
                type: String(rawDamage.base?.type ?? "physical")
            },
            bonuses: normalizeBonusArray(rawDamage.bonuses)
        }
    };
};
