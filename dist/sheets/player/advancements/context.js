import { ATTRIBUTE_CONFIG } from "../../actor/config.js";
import { localize } from "../../global-functions/utils.js";
import { computeAllowances, evolutionCode, EVOLUTION_BENEFITS, FINAL_TOUCHES, isAttributeMilestone, isTrainingMilestone, listAdvancements, PC_PER_EVOLUTION, HP_PER_EVOLUTION } from "../../../rules/progression.js";
const BENEFIT_LABEL_KEYS = {
    feat: "RMRPG.Actor.Advancements.Benefit.Feat",
    hp: "RMRPG.Actor.Advancements.Benefit.Hp",
    enhancement: "RMRPG.Actor.Advancements.Benefit.Enhancement"
};
const FINAL_TOUCH_LABEL_KEYS = {
    hp: "RMRPG.Actor.FinalTouch.Hp",
    feat: "RMRPG.Actor.FinalTouch.Feat",
    enhancement: "RMRPG.Actor.FinalTouch.Enhancement"
};
export const applyPlayerAdvancementsContext = (context) => {
    const player = context.system.player ?? {};
    const advancements = listAdvancements(player.advancements);
    const attributeOptions = [
        { value: "", label: "—" },
        ...ATTRIBUTE_CONFIG.map((entry) => ({ value: entry.key, label: localize(entry.labelKey) }))
    ];
    const benefitOptions = [
        { value: "", label: localize("RMRPG.Actor.Advancements.Benefit.None") },
        ...EVOLUTION_BENEFITS.map((value) => ({ value, label: localize(BENEFIT_LABEL_KEYS[value]) }))
    ];
    context.advancementEntries = advancements.map((entry, index) => {
        const number = index + 1;
        const path = `system.player.advancements.${entry.key}`;
        const attributeMilestone = isAttributeMilestone(number);
        return {
            key: entry.key,
            number,
            code: evolutionCode(number),
            path,
            description: entry.description,
            benefit: entry.benefit,
            benefitOptions,
            isAttributeMilestone: attributeMilestone,
            isTrainingMilestone: isTrainingMilestone(number),
            attrA: entry.attrA,
            attrB: entry.attrB,
            attributeOptions,
            attributeConflict: attributeMilestone && Boolean(entry.attrA) && entry.attrA === entry.attrB
        };
    });
    context.hasAdvancements = context.advancementEntries.length > 0;
    const finalTouch = FINAL_TOUCHES.includes(player.finalTouch) ? player.finalTouch : "";
    context.finalTouch = finalTouch;
    context.finalTouchOptions = [
        { value: "", label: localize("RMRPG.Actor.FinalTouch.None") },
        ...FINAL_TOUCHES.map((value) => ({ value, label: localize(FINAL_TOUCH_LABEL_KEYS[value]) }))
    ];
    const allowances = computeAllowances(advancements, finalTouch);
    const items = context.actor.items?.contents ?? [];
    const featCount = items.filter((item) => item.type === "feat").length;
    const enhancementCount = items
        .filter((item) => item.type === "ability")
        .reduce((sum, item) => {
        const list = Array.isArray(item.system?.ability?.enhancements) ? item.system.ability.enhancements : [];
        return sum + list.filter((entry) => String(entry?.id ?? "")).length;
    }, 0);
    const trainedCount = Number(context.trainedSkillCount ?? 0);
    context.progressionSummary = {
        evolutions: advancements.length,
        pcFromEvolutions: advancements.length * PC_PER_EVOLUTION,
        hpFromEvolutions: advancements.length * HP_PER_EVOLUTION,
        nextRankAt: player.progression?.nextRankAt ?? null,
        trainings: { allowed: allowances.trainings, used: trainedCount, over: trainedCount > allowances.trainings },
        feats: { allowed: allowances.feats, used: featCount, over: featCount > allowances.feats },
        enhancements: { allowed: allowances.enhancements, used: enhancementCount, over: enhancementCount > allowances.enhancements }
    };
};
