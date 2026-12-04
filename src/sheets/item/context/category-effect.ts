import { buildAbilityOptions } from "../../../abilities/rules.js";

export const applyCategoryEffectItemContext = (context: any) => {
  if (!context.isAbilityCategory) return;
  const localize = (key: string) => game.i18n.localize(key);
  const abilityOptions = buildAbilityOptions(localize);
  context.abilityCategoryOptions = abilityOptions.categories;
};
