import { buildTagContext } from "../tags.js";
export const applyBaseItemContext = (context, item) => {
    context.item = item;
    context.system = item.system ?? {};
    context.isWeapon = item.type === "weapon";
    context.isAbility = item.type === "ability";
    context.isAbilityCategory = item.type === "category-effect";
    context.isFeat = item.type === "feat";
    context.isAction = item.type === "acao";
    context.isEquipment = ["weapon", "consumable", "misc", "item"].includes(item.type);
    const tagContext = buildTagContext(item, context.system);
    context.typeTag = tagContext.typeTag;
    context.tagEntries = tagContext.tagEntries;
    context.statusOptions = [
        { value: "stowed", label: game.i18n.localize("RMRPG.Item.Status.Stowed") },
        { value: "hand", label: game.i18n.localize("RMRPG.Item.Status.InHand") },
        { value: "dropped", label: game.i18n.localize("RMRPG.Item.Status.Dropped") }
    ];
    const attributeOptions = [
        { value: "corpo", label: game.i18n.localize("RMRPG.Actor.Attributes.Corpo") },
        { value: "coordenacao", label: game.i18n.localize("RMRPG.Actor.Attributes.Coordenacao") },
        { value: "agilidade", label: game.i18n.localize("RMRPG.Actor.Attributes.Agilidade") },
        { value: "atencao", label: game.i18n.localize("RMRPG.Actor.Attributes.Atencao") },
        { value: "mente", label: game.i18n.localize("RMRPG.Actor.Attributes.Mente") },
        { value: "carisma", label: game.i18n.localize("RMRPG.Actor.Attributes.Carisma") }
    ];
    context.attributeOptions = attributeOptions;
    context.attributeOptionsWithNone = [
        { value: "none", label: game.i18n.localize("RMRPG.Item.Weapon.NoAttribute") },
        ...attributeOptions
    ];
    context.weaponCategoryOptions = [
        { value: "melee", label: game.i18n.localize("RMRPG.Item.Weapon.Category.Melee") },
        { value: "ranged", label: game.i18n.localize("RMRPG.Item.Weapon.Category.Ranged") },
        { value: "thrown", label: game.i18n.localize("RMRPG.Item.Weapon.Category.Thrown") }
    ];
    context.weaponRangeOptions = [
        { value: "melee", label: game.i18n.localize("RMRPG.Item.Weapon.Range.Melee") },
        { value: "5", label: "5" },
        { value: "10", label: "10" },
        { value: "15", label: "15" },
        { value: "20", label: "20" },
        { value: "25", label: "25" }
    ];
    context.weaponDieOptions = [
        { value: "d4", label: "d4" },
        { value: "d6", label: "d6" },
        { value: "d8", label: "d8" },
        { value: "d10", label: "d10" },
        { value: "d12", label: "d12" }
    ];
    context.weaponDamageTypeOptions = [
        { value: "physical", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Physical") },
        { value: "elemental", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Elemental") },
        { value: "mental", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Mental") },
        { value: "deteriorating", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Deteriorating") },
        { value: "none", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.None") }
    ];
};
