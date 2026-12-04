import { fromUuid } from "../../../foundry/compat.js";
import { rollDamageWithDialog } from "./damage.js";
import { bindChatCardActions, registerChatMessageHook } from "../../../ui/chat/hooks.js";
import { CHECK_FLAG, rollSkillOrDerivedCheck } from "./check.js";
import { SYSTEM_ID } from "../../../constants.js";
import { spendProtagonism } from "../../../actions/protagonism.js";
import { SECOND_CHANCE_MIN_DIE } from "../../../rules/protagonism.js";
import { UNARMED_ATTACK_ID } from "../../../actions/attack.js";
const resolveActor = async (uuid) => {
    if (!uuid)
        return null;
    try {
        const doc = await fromUuid(uuid);
        return doc?.documentName === "Actor" ? doc : doc?.actor ?? null;
    }
    catch (_error) {
        return null;
    }
};
/** Segunda Chance: gasta 1 PP e rola novamente; 9 ou menos no dado conta como 10. */
const handleSecondChance = async (chatItem) => {
    const data = chatItem?.getFlag?.(SYSTEM_ID, CHECK_FLAG);
    if (!data || data.isSecondChance || data.secondChanceUsed)
        return;
    const actor = await resolveActor(String(data.actorUuid ?? ""));
    if (!actor || actor.type !== "player" || !actor.isOwner)
        return;
    if (!(await spendProtagonism(actor)))
        return;
    await chatItem.setFlag(SYSTEM_ID, CHECK_FLAG, { ...data, secondChanceUsed: true });
    await rollSkillOrDerivedCheck({
        actor,
        label: `${data.label} — ${game.i18n.localize("RMRPG.Protagonism.SecondChance.Name")}`,
        totalModifier: Number(data.totalModifier ?? 0),
        dc: data.dc ?? null,
        targetInfoLabel: String(data.targetInfoLabel ?? ""),
        passosDeSucessos: Number(data.passosDeSucessos ?? 0),
        passosDeFalha: Number(data.passosDeFalha ?? 0),
        breakdownTags: [...(Array.isArray(data.breakdownTags) ? data.breakdownTags : []), game.i18n.localize("RMRPG.Protagonism.SecondChance.Tag")],
        damageButton: data.damageButton ?? null,
        minDie: SECOND_CHANCE_MIN_DIE,
        isSecondChance: true,
        attack: data.attack ?? null
    });
};
/** Botão de dano do cartão de teste: usa o resultado salvo (crítico → ×2 e Mortífero). */
const handleRollDamage = async (chatItem, trigger) => {
    const data = chatItem?.getFlag?.(SYSTEM_ID, CHECK_FLAG) ?? {};
    const formula = String(trigger.dataset.formula ?? "").trim();
    const itemName = String(trigger.dataset.itemName ?? "").trim();
    const itemId = String(data?.attack?.itemId ?? trigger.dataset.itemId ?? "").trim();
    const actorId = String(trigger.dataset.actorId ?? "");
    const actor = (await resolveActor(String(data.actorUuid ?? ""))) ?? (actorId ? game.actors?.get(actorId) : null);
    if (!actor)
        return;
    if (!actor.isOwner) {
        ui.notifications?.warn(game.i18n.localize("RMRPG.Attack.NotOwner"));
        return;
    }
    const unarmed = itemId === UNARMED_ATTACK_ID;
    const item = !unarmed && itemId ? actor.items?.get(itemId) ?? null : null;
    const critical = data?.outcome === "critical-success";
    await rollDamageWithDialog({
        actor,
        item,
        unarmed,
        critical,
        fallbackFormula: formula === "attack" ? "" : formula,
        itemName,
        sourceLabel: itemName || game.i18n.localize("RMRPG.Actor.Actions.Damage")
    });
};
export const setupCheckChatInteractions = () => {
    registerChatMessageHook("rmrpg-check-chat-actions", async (chatItem, html) => {
        const card = html.find(".rmrpg-check-card, .rmrpg-feat-card");
        if (!card.length)
            return;
        if (!chatItem?.isOwner) {
            card.find(".rmrpg-check-second-chance").remove();
            return;
        }
        if (card.find(".rmrpg-check-delete").length)
            return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "rmrpg-check-delete";
        button.setAttribute("aria-label", game.i18n.localize("RMRPG.Common.Delete"));
        button.setAttribute("title", game.i18n.localize("RMRPG.Common.Delete"));
        button.innerHTML = `<i class="fas fa-trash"></i>`;
        button.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();
            await chatItem.delete();
        });
        const root = card.get(0);
        if (!root)
            return;
        root.append(button);
        const secretBlocks = card.find(".rmrpg-check-outcome-secret");
        if (secretBlocks.length) {
            if (game.user?.isGM) {
                secretBlocks.addClass("revealed");
            }
            card.find(".rmrpg-check-outcome .reveal, .rmrpg-check-outcome .secret-reveal").remove();
        }
        const checkData = chatItem?.getFlag?.(SYSTEM_ID, CHECK_FLAG);
        if (!checkData || checkData.secondChanceUsed || checkData.isSecondChance) {
            card.find(".rmrpg-check-second-chance").remove();
        }
        card.each((_index, element) => {
            const root = element;
            bindChatCardActions(root, {
                "check-second-chance": async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await handleSecondChance(chatItem);
                },
                "check-roll-damage": async (event, trigger) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await handleRollDamage(chatItem, trigger);
                }
            });
        });
    });
};
