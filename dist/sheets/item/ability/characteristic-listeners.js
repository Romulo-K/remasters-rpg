import { buildAbilityOptions, getAbilityCharacteristicRule, getCharacteristicLevelChoices, normalizeAbilityData, calculateAbilityCost, sanitizeAbilityData } from "../../../abilities/rules.js";
import { openSelectPrompt } from "../../../ui/dialogs/form-dialog.js";
const isActorOwnedAbility = (sheet) => sheet.item.type === "ability" && sheet.item.parent?.documentName === "Actor";
const getActorRank = (sheet) => isActorOwnedAbility(sheet) ? String(sheet.item.parent.system?.rank?.value ?? "") : null;
const persistAbilityWithCost = async (sheet, ability) => {
    const actorRank = getActorRank(sheet);
    const sanitized = sanitizeAbilityData(ability, { actorRank });
    const cost = calculateAbilityCost(sanitized, { actorRank }).totalCost;
    await sheet.item.update({ "system.ability": sanitized, "system.cost": cost });
};
export const setupAbilityCharacteristicListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    const localize = (key) => game.i18n.localize(key);
    const options = buildAbilityOptions(localize);
    html.find("[data-action='ability-characteristic-add']").on("click", async (event) => {
        event.preventDefault();
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        const defaultId = options.characteristics[0]?.value ?? "";
        const rule = getAbilityCharacteristicRule(defaultId);
        ability.characteristics.push({
            id: defaultId,
            level: rule?.min ?? 1,
            damageType: defaultId === "destruicao" ? "physical" : "",
            areaType: defaultId === "area" ? "emanacao" : ""
        });
        await persistAbilityWithCost(sheet, ability);
    });
    html.find("[data-action='ability-characteristic-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        if (index >= ability.characteristics.length)
            return;
        ability.characteristics.splice(index, 1);
        await persistAbilityWithCost(sheet, ability);
    });
    html.find("[data-action='ability-characteristic-level-picker']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const ability = normalizeAbilityData(sheet.item.system?.ability);
        if (index >= ability.characteristics.length)
            return;
        const entry = ability.characteristics[index];
        const levelChoices = getCharacteristicLevelChoices(entry.id, localize);
        const fallbackRule = getAbilityCharacteristicRule(entry.id);
        const fallbackChoices = fallbackRule
            ? Array.from({ length: Math.max(1, fallbackRule.max - fallbackRule.min + 1) }, (_, i) => {
                const level = fallbackRule.min + i;
                return { value: String(level), label: String(level), level };
            })
            : [{ value: String(entry.level ?? 1), label: String(entry.level ?? 1), level: Number(entry.level ?? 1) }];
        const choices = levelChoices.length ? levelChoices : fallbackChoices;
        const selectedLevel = await openSelectPrompt({
            title: localize("RMRPG.Item.Ability.Characteristics.LevelLabel"),
            label: localize("RMRPG.Item.Ability.Characteristics.LevelLabel"),
            inputName: "level",
            selectedValue: String(entry.level ?? ""),
            options: choices.map((choice) => {
                const value = String(choice?.value ?? choice?.level ?? "");
                return {
                    value,
                    label: String(choice?.label ?? value)
                };
            })
        });
        if (selectedLevel === null || selectedLevel === undefined || selectedLevel === "")
            return;
        const parsedLevel = Number(selectedLevel);
        if (!Number.isFinite(parsedLevel))
            return;
        entry.level = parsedLevel;
        await persistAbilityWithCost(sheet, ability);
    });
};
