import { localize } from "../../global-functions/utils.js";
import { SYSTEM_ID } from "../../../constants.js";
import { formatSigned } from "../../../utils/text.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";
const OUTCOME_LEVELS = ["critical-failure", "failure", "success", "critical-success"];
const OUTCOME_TO_LEVEL = new Map(OUTCOME_LEVELS.map((outcome, index) => [outcome, index]));
const OUTCOME_LABEL_KEY = {
    "critical-success": "RMRPG.Dialogs.Roll.Outcomes.CriticalSuccess",
    success: "RMRPG.Dialogs.Roll.Outcomes.Success",
    failure: "RMRPG.Dialogs.Roll.Outcomes.Failure",
    "critical-failure": "RMRPG.Dialogs.Roll.Outcomes.CriticalFailure"
};
const clampOutcomeLevel = (value) => {
    if (!Number.isFinite(value))
        return 0;
    return Math.max(0, Math.min(OUTCOME_LEVELS.length - 1, Math.floor(value)));
};
const toStepValue = (value) => {
    const parsed = Number(value ?? 0);
    if (!Number.isFinite(parsed))
        return 0;
    return Math.max(0, Math.floor(parsed));
};
const normalizeOptionalDc = (value) => {
    if (value === null || value === undefined)
        return null;
    if (typeof value === "string" && value.trim() === "")
        return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.floor(parsed) : null;
};
const extractNaturalD20 = (roll) => {
    const d20 = Array.isArray(roll?.dice) ? roll.dice.find((die) => Number(die?.faces) === 20) : null;
    if (!d20)
        return null;
    const activeResult = Array.isArray(d20.results) ? d20.results.find((entry) => entry?.active !== false) : null;
    const value = Number(activeResult?.result ?? d20.total);
    return Number.isFinite(value) ? Math.floor(value) : null;
};
const resolveBaseOutcome = (total, dc, naturalD20) => {
    if (naturalD20 === 1)
        return "critical-failure";
    if (naturalD20 === 20 || total >= dc + 5)
        return "critical-success";
    if (total >= dc)
        return "success";
    return "failure";
};
const applyOutcomeSteps = (base, passosDeSucessos, passosDeFalha, naturalD20) => {
    // Natural 1 and natural 20 always lock the extreme result.
    if (naturalD20 === 1 || naturalD20 === 20)
        return base;
    const baseLevel = OUTCOME_TO_LEVEL.get(base) ?? 0;
    const shiftedLevel = clampOutcomeLevel(baseLevel + passosDeSucessos - passosDeFalha);
    return OUTCOME_LEVELS[shiftedLevel];
};
const buildFormulaLabel = (totalModifier) => {
    if (totalModifier === 0)
        return "1d20";
    return `1d20 ${totalModifier > 0 ? "+" : "-"} ${Math.abs(totalModifier)}`;
};
const getDiceRows = (roll) => {
    const rows = [];
    const dice = Array.isArray(roll?.dice) ? roll.dice : [];
    for (const die of dice) {
        const faces = Number(die?.faces ?? 0);
        if (!Number.isFinite(faces) || faces <= 0)
            continue;
        const values = Array.isArray(die?.results)
            ? die.results
                .filter((entry) => entry?.active !== false)
                .map((entry) => Number(entry?.result))
                .filter((value) => Number.isFinite(value))
                .map((value) => Math.floor(value))
            : [];
        rows.push({
            formula: `${Math.max(1, values.length)}d${faces}`,
            values,
            total: Number.isFinite(Number(die?.total)) ? Math.floor(Number(die.total)) : values.reduce((sum, value) => sum + value, 0)
        });
    }
    return rows;
};
const buildCheckChatContent = async (params) => {
    const { actor, label, rollTotal, totalModifier, roll, outcome, dc, targetInfoLabel, breakdownTags, damageButton } = params;
    const formulaLabel = buildFormulaLabel(totalModifier);
    const diceRows = getDiceRows(roll);
    const safeTags = breakdownTags.map((entry) => String(entry ?? "").trim()).filter(Boolean);
    const hideTargetInfoAsSecret = (() => {
        try {
            return Boolean(game.settings?.get?.(SYSTEM_ID, "gmSecretTargetInfo"));
        }
        catch (_error) {
            return false;
        }
    })();
    const normalizedDiceRows = diceRows.map((row) => ({
        ...row,
        hasValues: row.values.length > 0
    }));
    const normalizedTags = safeTags.map((tag) => ({ label: tag }));
    const defaultTag = `${localize("RMRPG.Dialogs.Roll.Value")} ${formatSigned(totalModifier)}`;
    const normalizedTargetInfoLabel = String(targetInfoLabel || (dc !== null ? `DC ${dc}` : "")).trim();
    const hasDamageButton = Boolean(damageButton && String(damageButton.formula ?? "").trim());
    return renderChatCard("check", {
        ...getChatMeta(actor),
        label,
        formulaLabel,
        rollTotal,
        diceRows: normalizedDiceRows,
        hasDiceRows: normalizedDiceRows.length > 0,
        tags: normalizedTags,
        hasTags: normalizedTags.length > 0,
        defaultTag,
        showOutcome: dc !== null && Boolean(outcome),
        outcomeClass: outcome === "success" || outcome === "critical-success" ? "is-success" : "is-failure",
        outcomeLabel: outcome ? localize(OUTCOME_LABEL_KEY[outcome]) : "",
        targetInfoLabel: normalizedTargetInfoLabel,
        showSecretTargetInfo: hideTargetInfoAsSecret && Boolean(normalizedTargetInfoLabel),
        hasDamageButton,
        damageLabel: localize("RMRPG.Actor.Actions.Damage"),
        damageFormula: String(damageButton?.formula ?? ""),
        damageActorId: String(actor?.id ?? ""),
        damageItemName: String(damageButton?.itemName ?? ""),
        damageItemId: String(damageButton?.itemId ?? "")
    });
};
export const rollSkillOrDerivedCheck = async ({ actor, label, totalModifier, dc = null, targetInfoLabel = "", passosDeSucessos = 0, passosDeFalha = 0, breakdownTags = [], damageButton = null }) => {
    const total = Number.isFinite(Number(totalModifier)) ? Math.floor(Number(totalModifier)) : 0;
    const roll = await new Roll("1d20 + @total", { total }).evaluate();
    const rollTotal = Math.floor(Number(roll.total ?? 0));
    const naturalD20 = extractNaturalD20(roll);
    const normalizedDc = normalizeOptionalDc(dc);
    const successSteps = toStepValue(passosDeSucessos);
    const failureSteps = toStepValue(passosDeFalha);
    let outcome = null;
    if (normalizedDc !== null) {
        const baseOutcome = resolveBaseOutcome(rollTotal, normalizedDc, naturalD20);
        outcome = applyOutcomeSteps(baseOutcome, successSteps, failureSteps, naturalD20);
    }
    const content = await buildCheckChatContent({
        actor,
        label,
        rollTotal,
        totalModifier: total,
        roll,
        outcome,
        dc: normalizedDc,
        naturalD20,
        targetInfoLabel: String(targetInfoLabel ?? "").trim(),
        breakdownTags,
        damageButton
    });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content
    });
    return {
        roll,
        total: rollTotal,
        dc: normalizedDc,
        naturalD20,
        outcome
    };
};
