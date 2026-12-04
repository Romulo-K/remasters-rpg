import { buildAbilityOptions } from "../../../abilities/rules.js";
import { CONDITION_GRADE_RANKS, clampConditionGrade, conditionCategoryCost } from "../../../rules/ability-rules.js";
import { CONDITIONS_WITH_SOURCE_CHOICE, GRADED_CONDITIONS } from "../../../rules/conditions.js";
export const applyCategoryEffectItemContext = (context) => {
    if (!context.isAbilityCategory)
        return;
    const localize = (key) => game.i18n.localize(key);
    const abilityOptions = buildAbilityOptions(localize);
    context.abilityCategoryOptions = abilityOptions.categories;
    const system = context.system ?? {};
    const isCondition = String(system.category ?? "") === "condicao";
    const grade = clampConditionGrade(system.grade ?? 1);
    context.categoryIsCondition = isCondition;
    context.categoryGrade = grade;
    context.categoryComputedCost = isCondition ? conditionCategoryCost(grade) : Number(system.cost ?? 0);
    context.categoryGradeOptions = CONDITION_GRADE_RANKS.map((rank, index) => ({
        value: String(index + 1),
        label: `${index + 1}º — ${conditionCategoryCost(index + 1)} PC (${localize("RMRPG.Actor.Rank")} ${rank})`
    }));
    context.categoryConditionOptions = [
        { value: "", label: "—" },
        ...GRADED_CONDITIONS.map((id) => ({ value: id, label: localize(`RMRPG.Conditions.Names.${id}`) }))
    ];
    context.categoryNeedsDetail = CONDITIONS_WITH_SOURCE_CHOICE.has(String(system.condition ?? ""));
    context.categoryCastingActionOptions = [
        { value: "0", label: localize("RMRPG.Item.AbilityCategory.CastingActionsNone") },
        { value: "1", label: localize("RMRPG.Item.Ability.CastingTime.OneAction") },
        { value: "2", label: localize("RMRPG.Item.Ability.CastingTime.TwoActions") },
        { value: "3", label: localize("RMRPG.Item.Ability.CastingTime.ThreeActions") }
    ];
};
