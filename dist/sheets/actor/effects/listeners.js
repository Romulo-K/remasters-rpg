import { bindDataActions } from "../../../ui/events/data-action-router.js";
import { changeConditionGrade, removeCondition, setCondition } from "../../../actions/conditions.js";
import { recoverStabilized, rollDeathCheck } from "../../../actions/death.js";
import { runManualConditionChecks } from "../../../documents/combat.js";
import { isGradedCondition } from "../../../rules/conditions.js";
export const bindEffectsListeners = (sheet, html) => {
    const root = html.get(0);
    if (!root)
        return;
    const actor = sheet.actor;
    bindDataActions(root, {
        "condition-add": async (event) => {
            event.preventDefault();
            const select = root.querySelector("[data-role='condition-add-id']");
            const gradeInput = root.querySelector("[data-role='condition-add-grade']");
            const id = String(select?.value ?? "");
            if (!id)
                return;
            const grade = isGradedCondition(id) ? Number(gradeInput?.value ?? 1) : 1;
            await setCondition(actor, id, { grade });
        },
        "condition-grade-up": async (event, trigger) => {
            event.preventDefault();
            await changeConditionGrade(actor, String(trigger.dataset.id ?? ""), 1);
        },
        "condition-grade-down": async (event, trigger) => {
            event.preventDefault();
            await changeConditionGrade(actor, String(trigger.dataset.id ?? ""), -1);
        },
        "condition-remove": async (event, trigger) => {
            event.preventDefault();
            await removeCondition(actor, String(trigger.dataset.id ?? ""));
        },
        "condition-check-all": async (event) => {
            event.preventDefault();
            await runManualConditionChecks(actor);
        },
        "death-check": async (event) => {
            event.preventDefault();
            await rollDeathCheck(actor);
        },
        "death-recover": async (event) => {
            event.preventDefault();
            await recoverStabilized(actor);
        },
        "effect-delete": async (event, trigger) => {
            event.preventDefault();
            const effect = actor.effects?.get(String(trigger.dataset.id ?? ""));
            if (effect)
                await effect.delete();
        },
        "effect-toggle": async (event, trigger) => {
            event.preventDefault();
            const effect = actor.effects?.get(String(trigger.dataset.id ?? ""));
            if (effect)
                await effect.update({ disabled: !effect.disabled });
        }
    });
    // Escolha da fonte (tipo de dano, atributo secundário, valor do Drenado…).
    root.querySelectorAll("[data-role='condition-detail']").forEach((input) => {
        input.addEventListener("change", async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const id = String(input.dataset.id ?? "");
            if (!id)
                return;
            await setCondition(actor, id, { detail: String(input.value ?? "") });
        });
    });
};
