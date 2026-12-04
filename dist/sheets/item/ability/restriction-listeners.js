import { saveSheetForm } from "../../shared/save-form.js";
import { calculateAbilityCost, normalizeAbilityData, sanitizeAbilityData } from "../../../abilities/rules.js";
/** Restrições adicionais da habilidade (regra da casa "várias restrições por habilidade"). */
const persist = async (sheet, ability) => {
    const actorRank = sheet.item.parent?.documentName === "Actor" ? String(sheet.item.parent.system?.rank?.value ?? "") : null;
    const sanitized = sanitizeAbilityData(ability, { actorRank });
    const cost = calculateAbilityCost(sanitized, { actorRank }).totalCost;
    await sheet.item.update({ "system.ability": sanitized, "system.cost": cost });
};
export const setupAbilityRestrictionListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    html.find("[data-action='ability-restriction-add']").on("click", async (event) => {
        event.preventDefault();
        await saveSheetForm(sheet, event);
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        ability.extraRestrictions.push({ id: "", description: "", advances: 0, advancesTarget: null });
        await persist(sheet, ability);
    });
    html.find("[data-action='ability-restriction-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await saveSheetForm(sheet, event);
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        if (index >= ability.extraRestrictions.length)
            return;
        ability.extraRestrictions.splice(index, 1);
        await persist(sheet, ability);
    });
};
