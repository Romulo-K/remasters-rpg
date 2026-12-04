import { normalizeAttackBonusConfig, normalizeDamageBonusConfig } from "../../../abilities/normalizers.js";
export const setupAbilityBonusListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    html.find("[data-action='ability-attack-bonus-add']").on("click", async (event) => {
        event.preventDefault();
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const bonuses = normalizeAttackBonusConfig(sheet.item.system?.abilityConfig?.attack?.bonuses).map((entry) => ({ ...entry }));
        bonuses.push({ label: "", value: 0 });
        await sheet.item.update({ "system.abilityConfig.attack.bonuses": bonuses });
    });
    html.find("[data-action='ability-attack-bonus-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const bonuses = normalizeAttackBonusConfig(sheet.item.system?.abilityConfig?.attack?.bonuses).map((entry) => ({ ...entry }));
        if (index >= bonuses.length)
            return;
        bonuses.splice(index, 1);
        await sheet.item.update({ "system.abilityConfig.attack.bonuses": bonuses });
    });
    html.find("[data-action='ability-damage-bonus-add']").on("click", async (event) => {
        event.preventDefault();
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const bonuses = normalizeDamageBonusConfig(sheet.item.system?.abilityConfig?.damage?.bonuses).map((entry) => ({ ...entry }));
        bonuses.push({ formula: "", type: "physical" });
        await sheet.item.update({ "system.abilityConfig.damage.bonuses": bonuses });
    });
    html.find("[data-action='ability-damage-bonus-remove']").on("click", async (event) => {
        event.preventDefault();
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        await sheet._onSubmit(event, { preventClose: true, preventRender: true });
        const bonuses = normalizeDamageBonusConfig(sheet.item.system?.abilityConfig?.damage?.bonuses).map((entry) => ({ ...entry }));
        if (index >= bonuses.length)
            return;
        bonuses.splice(index, 1);
        await sheet.item.update({ "system.abilityConfig.damage.bonuses": bonuses });
    });
};
