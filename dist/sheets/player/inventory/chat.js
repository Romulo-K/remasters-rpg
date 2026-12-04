import { ChatMessage, enrichHTML } from "../../../foundry/compat.js";
import { collectItemTags } from "../item-summary.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";
import { normalizeWeaponData } from "../../../rules/weapon-data.js";
import { RANK_BONUS_ATTRIBUTE, VALUED_TRAITS } from "../../../rules/attacks.js";
const capitalize = (value) => (value ? `${value[0].toUpperCase()}${value.slice(1)}` : value);
const ITEM_TYPE_ICONS = {
    weapon: "fa-khanda",
    consumable: "fa-flask",
    item: "fa-box-open",
    misc: "fa-toolbox"
};
const attributeLabel = (key, localize) => {
    if (!key || key === "none")
        return "";
    if (key === RANK_BONUS_ATTRIBUTE)
        return localize("RMRPG.Actor.RankBonus");
    return localize(`RMRPG.Actor.Attributes.${capitalize(key)}`);
};
/** Dados do cartão de item no chat (puro, para teste). */
export const buildItemChatData = (item, localize) => {
    const type = String(item?.type ?? "item");
    const system = item?.system ?? {};
    const stats = [];
    let traits = [];
    let categoryLabel = "";
    if (type === "weapon") {
        const weapon = normalizeWeaponData(system.weapon);
        categoryLabel = localize(`RMRPG.Item.Weapon.Category.${capitalize(weapon.category)}`);
        const attr = attributeLabel(weapon.resolvedDamageAttribute, localize);
        const dice = weapon.dice > 0 ? `${weapon.dice}${weapon.die}` : "0";
        const damageType = localize(`RMRPG.Item.Weapon.DamageType.${capitalize(weapon.damageType)}`);
        stats.push({ label: localize("RMRPG.ItemChat.Damage"), value: `${dice}${attr ? ` + ${attr}` : ""} · ${damageType}`, icon: "fa-burst" });
        stats.push({
            label: localize("RMRPG.ItemChat.Grip"),
            value: localize(weapon.grip === "two" ? "RMRPG.Attack.GripTwo" : "RMRPG.Attack.GripOne"),
            icon: "fa-hand-fist"
        });
        if (weapon.category !== "melee" && (weapon.distance.effective > 0 || weapon.distance.max > 0)) {
            stats.push({ label: localize("RMRPG.ItemChat.Range"), value: `${weapon.distance.effective} / ${weapon.distance.max}`, icon: "fa-crosshairs" });
        }
        if (weapon.usesAmmo && weapon.ammo.max > 0) {
            stats.push({ label: localize("RMRPG.Attack.Ammo"), value: `${weapon.ammo.value} / ${weapon.ammo.max}`, icon: "fa-box-archive" });
        }
        if (weapon.piercing > 0) {
            stats.push({ label: localize("RMRPG.ItemChat.Piercing"), value: String(weapon.piercing), icon: "fa-arrow-right-to-bracket" });
        }
        traits = weapon.traits.map((trait) => {
            const name = localize(`RMRPG.Attack.Traits.${trait.id}`);
            return VALUED_TRAITS.has(trait.id) ? `${name} ${trait.value}` : name;
        });
    }
    const weight = Number(system.weight);
    if (Number.isFinite(weight) && system.weight !== undefined && system.weight !== null) {
        stats.push({ label: localize("RMRPG.ItemChat.Weight"), value: String(weight), icon: "fa-weight-hanging" });
    }
    const price = Number(system.price);
    if (Number.isFinite(price) && price > 0) {
        stats.push({ label: localize("RMRPG.ItemChat.Price"), value: `$${price}`, icon: "fa-coins" });
    }
    const tags = type === "weapon" ? [] : collectItemTags(item).filter((tag) => tag.toLowerCase() !== type);
    return {
        itemName: String(item?.name ?? "-"),
        itemImg: String(item?.img ?? ""),
        itemType: type,
        typeIcon: ITEM_TYPE_ICONS[type] ?? "fa-box-open",
        typeLabel: localize(`TYPES.Item.${type}`),
        categoryLabel,
        stats,
        hasStats: stats.length > 0,
        traits,
        hasTraits: traits.length > 0,
        traitsLabel: localize("RMRPG.ItemChat.Traits"),
        tags,
        hasTags: tags.length > 0,
        tagsLabel: localize("RMRPG.Common.Tags"),
        descriptionLabel: localize("RMRPG.Common.Description")
    };
};
export const sendInventoryItemToChat = async (sheet, item) => {
    const description = await enrichHTML(String(item.system?.description ?? ""));
    const content = await renderChatCard("inventory-item", {
        ...getChatMeta(sheet.actor),
        ...buildItemChatData(item, (key) => game.i18n.localize(key)),
        description,
        hasDescription: description.trim().length > 0
    });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sheet.actor }),
        content
    });
};
