import { buildAbilityOptions, normalizeAbilityData, calculateAbilityCost, sanitizeAbilityData } from "../../../abilities/rules.js";
const isActorOwnedAbility = (sheet) => sheet.item.type === "ability" && sheet.item.parent?.documentName === "Actor";
const getActorRank = (sheet) => isActorOwnedAbility(sheet) ? String(sheet.item.parent.system?.rank?.value ?? "") : null;
const persistAbilityWithCost = async (sheet, ability) => {
    const actorRank = getActorRank(sheet);
    const sanitized = sanitizeAbilityData(ability, { actorRank });
    const cost = calculateAbilityCost(sanitized, { actorRank }).totalCost;
    await sheet.item.update({ "system.ability": sanitized, "system.cost": cost });
};
export const setupAbilityEnhancementListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    const localize = (key) => game.i18n.localize(key);
    const options = buildAbilityOptions(localize);
    html.find("[data-action='ability-enhancement-add']").on("click", async (event) => {
        event.preventDefault();
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        ability.enhancements.push({ id: options.enhancements[0]?.value ?? "" });
        await persistAbilityWithCost(sheet, ability);
    });
    html.find("[data-action='ability-enhancement-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        if (index >= ability.enhancements.length)
            return;
        ability.enhancements.splice(index, 1);
        await persistAbilityWithCost(sheet, ability);
    });
    html.find("[data-action='ability-enhancement-toggle']").on("click", (event) => {
        event.preventDefault();
        const button = event.currentTarget;
        const container = button.closest(".ability-enhancement-description");
        if (!container)
            return;
        const expanded = container.classList.toggle("is-expanded");
        button.setAttribute("aria-expanded", String(expanded));
    });
};
