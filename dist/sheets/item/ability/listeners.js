import { setupAbilityBonusListeners } from "./bonus-listeners.js";
import { setupAbilityCategoryListeners } from "./category-listeners.js";
import { setupAbilityCharacteristicListeners } from "./characteristic-listeners.js";
import { setupAbilityEnhancementListeners } from "./enhancement-listeners.js";
import { setupAbilityRestrictionListeners } from "./restriction-listeners.js";
export const setupAbilityListeners = (sheet, html) => {
    if (sheet.item.type !== "ability")
        return;
    setupAbilityCategoryListeners(sheet, html);
    setupAbilityCharacteristicListeners(sheet, html);
    setupAbilityEnhancementListeners(sheet, html);
    setupAbilityRestrictionListeners(sheet, html);
    setupAbilityBonusListeners(sheet, html);
};
