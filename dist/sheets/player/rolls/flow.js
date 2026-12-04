import { rollSkillOrDerivedCheck } from "./check.js";
import { openRollDialog } from "./dialog.js";
import { resolveTargetDc } from "./helpers.js";
import { rollReikiSurge } from "./reiki.js";
import { buildBreakdownTags } from "./helpers.js";
export const runCheckFlow = async (input) => {
    const result = await openRollDialog(input.dialogTitle, input.modifiers, input.allowCustomModifiers ?? true);
    if (!result)
        return null;
    const targetInfo = input.useTargetDc
        ? resolveTargetDc()
        : {
            dc: input.dc ?? null,
            targetInfoLabel: String(input.targetInfoLabel ?? "").trim()
        };
    const checkResult = await rollSkillOrDerivedCheck({
        actor: input.actor,
        label: input.label,
        totalModifier: result.total,
        dc: targetInfo.dc,
        targetInfoLabel: targetInfo.targetInfoLabel,
        passosDeSucessos: input.passosDeSucessos,
        passosDeFalha: input.passosDeFalha,
        breakdownTags: input.breakdownTags ?? buildBreakdownTags(result.modifiers),
        damageButton: input.damageButton ?? null,
        attack: input.attack ?? null,
        upgradeSuccessToCritical: Boolean(input.upgradeSuccessToCritical)
    });
    if (input.reikiSurge) {
        const triggerModifierKey = String(input.reikiSurge.triggerModifierKey ?? "reiki-surge");
        const triggered = result.modifiers.some((modifier) => modifier.key === triggerModifierKey && modifier.checked);
        if (triggered) {
            await rollReikiSurge(input.reikiSurge.sheet ?? { actor: input.actor }, {
                lossThreshold: input.reikiSurge.lossThreshold
            });
        }
    }
    return checkResult;
};
