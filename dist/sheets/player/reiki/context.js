import { MAX_PROTAGONISM_POINTS } from "../../actor/config.js";
import { clampInteger, localize } from "../../global-functions/utils.js";
import { maxPausesPerDay } from "../../../rules/rest.js";
import { ASPECTS, isAspect } from "../../../rules/protagonism.js";
export const applyPlayerReikiContext = (context) => {
    const reikiMax = Math.max(0, Math.floor(Number(context.system.player?.reiki?.max ?? 0)));
    const reikiCurrent = Math.max(0, Math.floor(Number(context.system.player?.reiki?.current ?? 0)));
    const reikiClamped = Math.min(reikiCurrent, reikiMax);
    context.reikiMax = reikiMax;
    context.reikiCurrent = reikiClamped;
    context.reikiPercent = reikiMax > 0 ? Math.max(0, Math.min(100, (reikiClamped / reikiMax) * 100)) : 0;
    const rankBonus = Number(context.system.rank?.bonus ?? 0);
    context.pausesUsed = Math.max(0, Math.floor(Number(context.system.player?.rest?.pausesUsed ?? 0)));
    context.pausesMax = maxPausesPerDay(rankBonus);
    context.canPause = context.pausesUsed < context.pausesMax;
    context.canMeditate = reikiClamped < reikiMax;
    const protagonismPoints = clampInteger(Number(context.system.player?.protagonismPoints ?? 1), 0, MAX_PROTAGONISM_POINTS);
    context.protagonismPoints = protagonismPoints;
    context.protagonismSlots = Array.from({ length: MAX_PROTAGONISM_POINTS }, (_, index) => {
        const value = index + 1;
        return {
            value,
            active: value <= protagonismPoints
        };
    });
    context.hasProtagonism = protagonismPoints > 0;
    // Aspecto (livro, Cap. 1): dois usos exclusivos de PP.
    const aspect = context.system.player?.aspect;
    context.aspect = isAspect(aspect) ? aspect : "";
    context.aspectOptions = [
        { value: "", label: localize("RMRPG.Aspects.None") },
        ...ASPECTS.map((id) => ({ value: id, label: localize(`RMRPG.Aspects.${id}.Name`) }))
    ];
    context.aspectInfo = context.aspect
        ? {
            name: localize(`RMRPG.Aspects.${context.aspect}.Name`),
            flavor: localize(`RMRPG.Aspects.${context.aspect}.Flavor`),
            use1: localize(`RMRPG.Aspects.${context.aspect}.Use1`),
            use2: localize(`RMRPG.Aspects.${context.aspect}.Use2`)
        }
        : null;
};
