import { formatSigned } from "../../global-functions/utils.js";
import { SYSTEM_ID } from "../../../constants.js";
import { computePraPenalty, hasTrait, RANK_BONUS_ATTRIBUTE, resolveWeaponDie, VALUED_TRAITS } from "../../../rules/attacks.js";
import { normalizeWeaponData } from "../../../rules/weapon-data.js";
import { getAttackWeapon, getPraState, OSCILLATING_FLAG } from "../../../actions/attack.js";
import { isSummonStrike } from "../../../actions/summon.js";
import { collectTagNames } from "../../../utils/tags.js";
const getItemTags = (item) => {
    return new Set(collectTagNames([item?.type, ...(Array.isArray(item?.system?.tags) ? item.system.tags : [])]).map((tag) => tag.toLowerCase()));
};
const attrValue = (context, key) => {
    if (key === "none")
        return 0;
    if (key === RANK_BONUS_ATTRIBUTE)
        return Math.trunc(Number(context.rankBonus ?? context.system?.rank?.bonus ?? 0));
    return Math.trunc(Number(context.system.attributes?.[key]?.value ?? 0));
};
const describeWeaponDamage = (weapon, context, critical = false) => {
    const die = resolveWeaponDie({ die: weapon.die, traits: weapon.traits, twoHanded: weapon.grip === "two", critical });
    const parts = [weapon.dice > 0 ? `${weapon.dice}${die}` : "0"];
    const attr = attrValue(context, weapon.resolvedDamageAttribute);
    if (attr !== 0)
        parts.push(formatSigned(attr));
    for (const bonus of weapon.damageBonuses) {
        parts.push(bonus.formula.startsWith("+") || bonus.formula.startsWith("-") ? bonus.formula : `+${bonus.formula}`);
    }
    const formula = parts.join(" ");
    return critical ? `(${formula}) × 2` : formula;
};
const describeTraits = (weapon) => weapon.traits.map((trait) => {
    const name = game.i18n.localize(`RMRPG.Attack.Traits.${trait.id}`);
    return VALUED_TRAITS.has(trait.id) ? `${name} ${trait.value}` : name;
});
const buildActionList = (items, tag, exclude = []) => items
    .filter((item) => {
    const tags = getItemTags(item);
    if (!tags.has(tag))
        return false;
    return !exclude.some((excluded) => tags.has(excluded));
})
    .map((item) => ({
    id: String(item.id ?? ""),
    name: String(item.name ?? ""),
    sort: Number(item.sort ?? 0)
}))
    .filter((entry) => entry.id && entry.name)
    .sort((a, b) => {
    if (a.sort !== b.sort)
        return a.sort - b.sort;
    return a.name.localeCompare(b.name);
});
export const applyPlayerActionsContext = (context) => {
    const allItems = context.actor.items?.contents ?? [];
    const rawAttackItems = allItems.filter((item) => item.type === "weapon" || getItemTags(item).has("ataque"));
    const rankBonus = Math.trunc(Number(context.rankBonus ?? context.system?.rank?.bonus ?? 0));
    const pra = getPraState(context.actor);
    context.praInfo = {
        onTurn: pra.onTurn,
        attacks: pra.previousAttacks,
        label: game.i18n.format("RMRPG.Attack.PraCounter", { count: pra.previousAttacks })
    };
    const buildAttackRow = (weapon, rowContext) => {
        const hitAttr = weapon.resolvedHitAttribute;
        const hitBonusTotal = weapon.hitBonuses.reduce((total, bonus) => total + bonus.value, 0);
        const attackMod = attrValue(context, hitAttr) + hitBonusTotal + (weapon.improvised ? 0 : rankBonus);
        const praPenalty = computePraPenalty({ previousAttacks: 1, category: weapon.category, light: weapon.light });
        return {
            attackMod,
            praMod: attackMod + praPenalty + rowContext.praBase,
            attackModLabel: formatSigned(attackMod),
            praModLabel: formatSigned(attackMod + praPenalty),
            damageFormula: describeWeaponDamage(weapon, context),
            critFormula: describeWeaponDamage(weapon, context, true),
            traitLabels: describeTraits(weapon),
            hasTraits: weapon.traits.length > 0,
            categoryLabel: game.i18n.localize(`RMRPG.Item.Weapon.Category.${weapon.category[0].toUpperCase()}${weapon.category.slice(1)}`)
        };
    };
    const unarmed = getAttackWeapon(null);
    context.unarmedAttack = {
        name: game.i18n.localize("RMRPG.Attack.Unarmed"),
        ...buildAttackRow(unarmed, { praBase: 0 })
    };
    context.attackItems = rawAttackItems
        .map((item) => {
        const isWeapon = item.type === "weapon";
        const weapon = isWeapon ? normalizeWeaponData(item.system?.weapon) : null;
        const row = weapon
            ? buildAttackRow(weapon, { praBase: 0 })
            : {
                attackMod: 0,
                praMod: -5,
                attackModLabel: formatSigned(0),
                praModLabel: formatSigned(-5),
                damageFormula: "0",
                critFormula: "0",
                traitLabels: [],
                hasTraits: false,
                categoryLabel: ""
            };
        // Golpes do Aliado: armas naturais gerenciadas pela ficha (sempre prontas, sem sacar/guardar/soltar).
        const naturalStrike = isSummonStrike(item);
        const status = naturalStrike ? "hand" : String(item.system?.status ?? "stowed");
        const isReady = !isWeapon || status === "hand";
        return {
            id: String(item.id ?? ""),
            name: String(item.name ?? ""),
            img: item.img ?? "",
            sort: Number(item.sort ?? 0),
            isWeapon,
            canDelete: !isWeapon,
            isReady,
            isStowed: isWeapon && status !== "hand",
            canDraw: isWeapon && !naturalStrike && status !== "hand",
            canSheathe: isWeapon && !naturalStrike && status === "hand",
            canDrop: isWeapon && !naturalStrike && status === "hand",
            naturalStrike,
            ...row,
            usesAmmo: Boolean(weapon?.usesAmmo),
            ammoValue: weapon?.ammo.value ?? 0,
            ammoMax: weapon?.ammo.max ?? 0,
            ammoEmpty: Boolean(weapon?.usesAmmo && weapon.ammo.value < 1),
            isVersatile: Boolean(weapon && hasTrait(weapon.traits, "versatil")),
            twoHanded: weapon?.grip === "two",
            improvised: Boolean(weapon?.improvised),
            oscillatingReady: Boolean(weapon && hasTrait(weapon.traits, "oscilante") && item.getFlag?.(SYSTEM_ID, OSCILLATING_FLAG))
        };
    })
        .filter((entry) => entry.id && entry.name)
        .sort((a, b) => {
        if (a.sort !== b.sort)
            return a.sort - b.sort;
        return a.name.localeCompare(b.name);
    });
    context.actionItems = buildActionList(allItems, "acao", ["ataque", "reacao"]);
    context.reactionItems = buildActionList(allItems, "reacao");
};
