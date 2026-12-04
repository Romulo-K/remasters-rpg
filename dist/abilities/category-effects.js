import { calculateAbilityCost, getCategoryTag, getCategoryTooltip, listCategoryTags, normalizeAbilityData, sanitizeAbilityData } from "./rules.js";
import { resolveAbilityCategories } from "./category-links.js";
import { ABILITY_PARENT_FLAG, SYSTEM_ID } from "../constants.js";
import { mergeManagedTags } from "../utils/tags.js";
export const syncAbilitiesForCategoryEffect = async (item) => {
    if (!item || item.type !== "category-effect")
        return;
    const actor = item.parent;
    if (actor?.documentName !== "Actor")
        return;
    const parentAbilityId = String(item.getFlag?.(SYSTEM_ID, ABILITY_PARENT_FLAG) ?? "");
    if (!parentAbilityId)
        return;
    const abilityItem = actor.items?.get(parentAbilityId);
    if (!abilityItem || abilityItem.type !== "ability")
        return;
    const ability = normalizeAbilityData(abilityItem.system?.ability);
    const resolvedCategories = resolveAbilityCategories(abilityItem, ability);
    const actorRank = String(actor.system?.rank?.value ?? "");
    const sanitized = sanitizeAbilityData({ ...ability, categories: resolvedCategories }, { actorRank });
    const costInfo = calculateAbilityCost(sanitized, { actorRank });
    const localize = (key) => game.i18n.localize(key);
    const categoryTagNames = new Set(listCategoryTags(localize).map((tag) => tag.toLowerCase()));
    const categoryTags = sanitized.categories
        .map((entry) => ({
        name: getCategoryTag(entry.category, localize),
        tooltip: getCategoryTooltip(entry.category, localize)
    }))
        .filter((entry) => entry.name);
    const mergedTags = mergeManagedTags({
        current: abilityItem.system?.tags,
        managed: categoryTags,
        managedNames: categoryTagNames
    });
    await abilityItem.update({
        "system.ability": sanitized,
        "system.cost": costInfo.totalCost,
        "system.tags": mergedTags
    });
};
