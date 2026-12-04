import { applyBaseItemContext } from "./context/base.js";
import { applyWeaponItemContext } from "./context/weapon.js";
import { applyAbilityItemContext } from "./context/ability.js";
import { applyCategoryEffectItemContext } from "./context/category-effect.js";
import { applyFeatItemContext } from "./context/feat.js";
import { applyActionItemContext } from "./context/action.js";
import { themeClasses } from "../../ui/theme.js";
import { isMobileMode } from "../../ui/mobile.js";
export const buildItemContext = async (sheet, context) => {
    const item = context.item ?? sheet.item ?? sheet.document ?? sheet.object;
    if (!item)
        return context;
    context.themeClass = themeClasses();
    context.isMobile = isMobileMode();
    applyBaseItemContext(context, item);
    applyFeatItemContext(context);
    applyActionItemContext(context);
    applyWeaponItemContext(context);
    applyCategoryEffectItemContext(context);
    applyAbilityItemContext(context, item);
    return context;
};
