import { clampInteger, formatSigned } from "../../global-functions/utils.js";
import { calculateAbilityCost, normalizeAbilityData } from "../../../abilities/rules.js";
import { resolveAbilityCategories } from "../../../abilities/category-links.js";
import { collectItemTags, getItemDescriptionText } from "../item-summary.js";
import { ACTIVE_ABILITY_FLAG, SYSTEM_ID } from "../../../constants.js";
export const applyPlayerAbilitiesContext = (context) => {
    const abilities = context.actor.items?.filter((item) => item.type === "ability") ?? [];
    const actorRank = String(context.system?.rank?.value ?? "");
    abilities.sort((a, b) => {
        const aSort = Number(a.sort ?? 0);
        const bSort = Number(b.sort ?? 0);
        if (aSort !== bSort)
            return aSort - bSort;
        return String(a.name ?? "").localeCompare(String(b.name ?? ""));
    });
    context.abilityItems = abilities.map((item) => {
        const rawAbility = item.system?.ability;
        let computedCost = Number(item.system?.cost ?? 0);
        if (rawAbility && typeof rawAbility === "object") {
            const ability = normalizeAbilityData(rawAbility);
            const resolvedCategories = resolveAbilityCategories(item, ability);
            computedCost = calculateAbilityCost({ ...ability, categories: resolvedCategories }, { actorRank }).totalCost;
        }
        const tags = collectItemTags(item);
        const active = item.getFlag?.(SYSTEM_ID, ACTIVE_ABILITY_FLAG) ?? null;
        const description = getItemDescriptionText(item);
        return {
            id: String(item.id ?? ""),
            name: String(item.name ?? ""),
            img: String(item.img ?? ""),
            cost: clampInteger(Number(computedCost ?? 0), 0, 9999),
            tags,
            description,
            active: Boolean(active),
            activeDuration: Number(active?.duration ?? 0)
        };
    });
    const durationKeys = {
        2: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationScene",
        3: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationHours",
        4: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationDay",
        5: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationPermanent"
    };
    context.activeAbilities = context.abilityItems
        .filter((entry) => entry.active)
        .map((entry) => ({
        ...entry,
        durationLabel: durationKeys[entry.activeDuration] ? game.i18n.localize(durationKeys[entry.activeDuration]) : ""
    }));
    const pcTotal = clampInteger(Number(context.system.player?.pc?.total ?? 0), 0, 9999);
    const pcSpent = context.abilityItems.reduce((sum, item) => sum + Number(item.cost ?? 0), 0);
    context.pcTotal = pcTotal;
    context.pcBonus = Math.floor(Number(context.system.player?.pc?.bonus ?? 0));
    context.pcSpent = pcSpent;
    context.pcRemaining = Math.max(0, pcTotal - pcSpent);
    context.pcOverspent = pcSpent > pcTotal;
    context.pcOverspentLabel = game.i18n.format("RMRPG.Actor.Abilities.Overspent", { value: pcSpent - pcTotal });
    const castingAttribute = String(context.system.player?.casting?.attribute ?? "mente");
    const attributeOptions = Array.isArray(context.attributeOptions) ? context.attributeOptions : [];
    const castingAttributeLabel = attributeOptions.find((option) => option.value === castingAttribute)?.label ?? "Mente";
    const castingAttributeValue = Number(context.system.attributes?.[castingAttribute]?.value ?? 0);
    const rankBonus = Number(context.rankBonus ?? 0);
    context.cdeValue = Math.floor(12 + castingAttributeValue + rankBonus);
    const castingAttackMod = Math.floor(castingAttributeValue + rankBonus);
    context.castingAttribute = castingAttribute;
    context.castingAttributeLabel = castingAttributeLabel;
    context.castingAttackMod = castingAttackMod;
    context.castingAttackModLabel = formatSigned(castingAttackMod);
    context.cdeBreakdown = [
        `12`,
        `${castingAttributeLabel}: ${castingAttributeValue}`,
        `BR: ${rankBonus}`,
        `Total: ${context.cdeValue}`
    ].join("\n");
    context.castingAttackBreakdown = [
        `${castingAttributeLabel}: ${castingAttributeValue}`,
        `BR: ${rankBonus}`,
        `Total: ${formatSigned(castingAttackMod)}`
    ].join("\n");
};
