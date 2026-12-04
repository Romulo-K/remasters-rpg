import { localize } from "../../global-functions/utils.js";
import { escapeHtml } from "../item-summary.js";
import { rollReikiSurge } from "./reiki.js";
import { toSafeInteger } from "./damage-eval.js";
import { bindChatCardActions } from "../../../ui/chat/hooks.js";
const buildDamageApplicationChatContent = (params) => {
    const { targetActor, finalDamage, soakValue, currentHp, nextHp, useBlock } = params;
    const actorName = String(targetActor?.name ?? "-");
    const summary = localize(useBlock ? "RMRPG.Chat.DamageAbsorbed" : "RMRPG.Chat.DamageApplied", {
        name: actorName,
        damage: finalDamage,
        soak: soakValue
    });
    const hpLabel = localize("RMRPG.Actor.HitPoints");
    return `
    <article class="rmrpg-damage-result-card">
      <div class="rmrpg-damage-result-summary">${escapeHtml(summary)}</div>
      <div class="rmrpg-damage-result-resource">${escapeHtml(hpLabel)}: ${currentHp} -> ${nextHp}</div>
    </article>
  `;
};
export const applyDamageToTarget = async (sourceActor, baseDamage, multiplier, useBlock) => {
    const targets = Array.from(game.user?.targets ?? []);
    const controlled = canvas?.tokens?.controlled ?? [];
    const token = targets.length === 1 ? targets[0] : controlled.length === 1 ? controlled[0] : null;
    if (!token?.actor) {
        ui.notifications.error(localize("RMRPG.Errors.SelectSingleTarget"));
        return;
    }
    const safeBase = Number.isFinite(baseDamage) ? baseDamage : 0;
    const safeMultiplier = Number.isFinite(multiplier) ? multiplier : 1;
    const scaledDamage = Math.max(0, Math.floor(safeBase * safeMultiplier));
    const soakValue = useBlock ? Math.max(0, toSafeInteger(token.actor.system?.rank?.bonus, 0) * 2) : 0;
    const finalDamage = Math.max(0, scaledDamage - soakValue);
    const currentHp = Math.max(0, toSafeInteger(token.actor.system?.hp?.value, 0));
    const nextHp = Math.max(0, currentHp - finalDamage);
    await token.actor.update({ "system.hp.value": nextHp });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor ?? null }),
        content: buildDamageApplicationChatContent({
            targetActor: token.actor,
            finalDamage,
            soakValue,
            currentHp,
            nextHp,
            useBlock
        })
    });
    if (useBlock) {
        await rollReikiSurge({ actor: token.actor });
    }
};
export const bindDamageCardControls = (messageId, sourceActor) => {
    const hook = Hooks.on("renderChatMessage", (chatItem, html) => {
        if (chatItem.id !== messageId)
            return;
        Hooks.off("renderChatMessage", hook);
        const root = html.find(".rmrpg-damage-card");
        if (!root.length)
            return;
        const rootElement = root.get(0);
        if (!rootElement)
            return;
        let soakActive = false;
        const baseDamage = Number(root.data("total") ?? 0);
        bindChatCardActions(rootElement, {
            "damage-soak-toggle": async (event, trigger) => {
                event.preventDefault();
                event.stopPropagation();
                soakActive = !soakActive;
                trigger.classList.toggle("is-active", soakActive);
                trigger.setAttribute("data-active", soakActive ? "true" : "false");
            },
            "damage-apply": async (event, trigger) => {
                event.preventDefault();
                event.stopPropagation();
                const multiplier = Number(trigger.dataset.mult ?? 1);
                await applyDamageToTarget(sourceActor, baseDamage, multiplier, soakActive);
            }
        });
    });
};
