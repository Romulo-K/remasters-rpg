import { saveSheetForm } from "../../shared/save-form.js";
import { fromUuid, getDragEventData } from "../../../foundry/compat.js";
import { buildAbilityOptions, getAbilityCategoryRule, getCategoryLabel, getCategoryTag, getCategoryTooltip, resolveCost, listCategoryTags, normalizeAbilityData, calculateAbilityCost, sanitizeAbilityData } from "../../../abilities/rules.js";
import { ABILITY_PARENT_FLAG, SYSTEM_ID } from "../../../constants.js";
import { resolveAbilityCategories, getLinkedCategoryItems } from "../../../abilities/category-links.js";
import { mergeManagedTags } from "../../../utils/tags.js";
const isActorOwnedAbility = (sheet) => sheet.item.type === "ability" && sheet.item.parent?.documentName === "Actor";
const getActorRank = (sheet) => isActorOwnedAbility(sheet) ? String(sheet.item.parent.system?.rank?.value ?? "") : null;
const findLinkedCategoryItem = (sheet, entry) => {
    if (!isActorOwnedAbility(sheet))
        return null;
    const linkedItems = getLinkedCategoryItems(sheet.item);
    const entryId = String(entry?.id ?? "");
    const entryUuid = String(entry?.uuid ?? "");
    for (const item of linkedItems) {
        if (entryId && String(item.id ?? "") === entryId)
            return item;
        if (entryUuid && String(item.uuid ?? "") === entryUuid)
            return item;
    }
    return null;
};
const removeStoredCategoryEntry = (ability, entry, fallbackIndex, useFallback = true) => {
    const entryId = String(entry?.id ?? "");
    const entryUuid = String(entry?.uuid ?? "");
    let index = -1;
    if (entryId) {
        index = ability.categories.findIndex((candidate) => String(candidate?.id ?? "") === entryId);
    }
    if (index < 0 && entryUuid) {
        index = ability.categories.findIndex((candidate) => String(candidate?.uuid ?? "") === entryUuid);
    }
    if (index < 0 && useFallback) {
        index = fallbackIndex;
    }
    if (index < 0 || index >= ability.categories.length)
        return;
    ability.categories.splice(index, 1);
};
const createLinkedCategoryEffect = async (sheet, data) => {
    if (!isActorOwnedAbility(sheet))
        return null;
    const actor = sheet.item.parent;
    const parentAbilityId = String(sheet.item.id ?? "");
    const created = await actor.createEmbeddedDocuments("Item", [
        {
            name: data.name,
            type: "category-effect",
            img: data.img || "icons/svg/book.svg",
            system: {
                category: data.category,
                cost: data.cost,
                description: data.description,
                grade: data.grade ?? 1,
                condition: data.condition ?? "",
                conditionDetail: data.conditionDetail ?? "",
                castingActions: data.castingActions ?? 0
            },
            flags: {
                [SYSTEM_ID]: {
                    [ABILITY_PARENT_FLAG]: parentAbilityId
                }
            }
        }
    ]);
    return created?.[0] ?? null;
};
const syncCategoryTags = async (sheet, ability) => {
    const localize = (key) => game.i18n.localize(key);
    const categoryTagNames = new Set(listCategoryTags(localize).map((tag) => tag.toLowerCase()));
    const selectedTags = ability.categories
        .map((entry) => ({
        name: getCategoryTag(entry.category, localize),
        tooltip: getCategoryTooltip(entry.category, localize)
    }))
        .filter((entry) => entry.name);
    const merged = mergeManagedTags({
        current: sheet.item.system?.tags,
        managed: selectedTags,
        managedNames: categoryTagNames
    });
    await sheet.item.update({ "system.tags": merged });
};
export const setupAbilityCategoryListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    const localize = (key) => game.i18n.localize(key);
    const options = buildAbilityOptions(localize);
    const resolveCategoryLabel = (category) => getCategoryLabel(category, localize) || category;
    const persistAbility = async (ability) => {
        const actorRank = getActorRank(sheet);
        const resolvedCategories = resolveAbilityCategories(sheet.item, ability);
        const sanitized = sanitizeAbilityData({ ...ability, categories: resolvedCategories }, { actorRank });
        const cost = calculateAbilityCost(sanitized, { actorRank }).totalCost;
        await sheet.item.update({ "system.ability": sanitized, "system.cost": cost });
        await syncCategoryTags(sheet, sanitized);
        return sanitized;
    };
    html.find("[data-action='ability-category-add']").on("click", async (event) => {
        event.preventDefault();
        await saveSheetForm(sheet, event);
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        const defaultCategory = options.categories[0]?.value ?? "";
        const rule = getAbilityCategoryRule(defaultCategory);
        const defaultCost = resolveCost(rule?.cost, 1);
        if (isActorOwnedAbility(sheet)) {
            const created = await createLinkedCategoryEffect(sheet, {
                name: localize("RMRPG.Item.AbilityCategory.NewName"),
                img: "icons/svg/book.svg",
                category: defaultCategory,
                cost: defaultCost,
                description: ""
            });
            if (created?.sheet) {
                created.sheet.render({ force: true });
            }
            await persistAbility(ability);
            return;
        }
        ability.categories.push({
            id: "",
            uuid: "",
            name: resolveCategoryLabel(defaultCategory),
            img: "icons/svg/book.svg",
            category: defaultCategory,
            cost: defaultCost,
            description: "",
            grade: 1,
            condition: "",
            conditionDetail: "",
            castingActions: 0
        });
        await persistAbility(ability);
    });
    html.find("[data-action='ability-category-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await saveSheetForm(sheet, event);
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        const resolvedCategories = resolveAbilityCategories(sheet.item, ability);
        if (index >= resolvedCategories.length)
            return;
        const entry = resolvedCategories[index];
        const linkedItem = findLinkedCategoryItem(sheet, entry);
        if (linkedItem) {
            await sheet.item.parent.deleteEmbeddedDocuments("Item", [linkedItem.id]);
        }
        removeStoredCategoryEntry(ability, entry, index, !linkedItem);
        await persistAbility(ability);
    });
    html.find("[data-action='ability-category-open']").on("click", async (event) => {
        event.preventDefault();
        const id = String(event.currentTarget.dataset.id ?? "");
        if (id && isActorOwnedAbility(sheet)) {
            const item = sheet.item.parent.items?.get(id);
            if (item?.sheet) {
                item.sheet.render({ force: true });
            }
            return;
        }
        const uuid = String(event.currentTarget.dataset.uuid ?? "");
        if (!uuid)
            return;
        const item = await fromUuid(uuid);
        if (item?.sheet) {
            item.sheet.render({ force: true });
        }
    });
    const categoryTable = html.find(".ability-category-table").get(0);
    if (!categoryTable)
        return;
    categoryTable.addEventListener("dragover", (event) => {
        const dragEvent = event;
        const data = getDragEventData(dragEvent);
        if (data?.type !== "Item")
            return;
        event.preventDefault();
    });
    categoryTable.addEventListener("drop", async (event) => {
        const dragEvent = event;
        const data = getDragEventData(dragEvent);
        if (!data || data.type !== "Item")
            return;
        event.preventDefault();
        event.stopPropagation();
        await saveSheetForm(sheet, dragEvent);
        let itemData = data.data;
        let uuid = String(data.uuid ?? "");
        if (!itemData && data.uuid) {
            const item = await fromUuid(data.uuid);
            if (item) {
                itemData = item.toObject();
                uuid = item.uuid;
            }
        }
        if (!itemData || itemData.type !== "category-effect")
            return;
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        const rawSystem = itemData.system ?? {};
        const entryData = {
            name: String(itemData.name ?? localize("RMRPG.Item.AbilityCategory.NewName")),
            img: String(itemData.img ?? "icons/svg/book.svg"),
            category: String(rawSystem.category ?? ""),
            cost: Number(rawSystem.cost ?? 0),
            description: String(rawSystem.description ?? ""),
            grade: Number(rawSystem.grade ?? 1),
            condition: String(rawSystem.condition ?? ""),
            conditionDetail: String(rawSystem.conditionDetail ?? ""),
            castingActions: Number(rawSystem.castingActions ?? 0)
        };
        if (isActorOwnedAbility(sheet)) {
            await createLinkedCategoryEffect(sheet, {
                ...entryData,
                cost: Number.isFinite(entryData.cost) ? entryData.cost : 0
            });
            await persistAbility(ability);
            return;
        }
        ability.categories.push({
            id: "",
            uuid,
            name: entryData.name || resolveCategoryLabel(entryData.category),
            img: entryData.img,
            category: entryData.category,
            cost: Number.isFinite(entryData.cost) ? entryData.cost : 0,
            description: entryData.description,
            grade: entryData.grade,
            condition: entryData.condition,
            conditionDetail: entryData.conditionDetail,
            castingActions: entryData.castingActions
        });
        await persistAbility(ability);
    });
};
