import { buildAbilityOptions } from "../../../abilities/rules.js";
export const applyCategoryEffectItemContext = (context) => {
    if (!context.isAbilityCategory)
        return;
    const localize = (key) => game.i18n.localize(key);
    const abilityOptions = buildAbilityOptions(localize);
    context.abilityCategoryOptions = abilityOptions.categories;
};
