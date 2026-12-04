import { ChatMessage, fromUuidSync } from "../../../foundry/compat.js";
import { localize } from "../../global-functions/utils.js";
import { escapeHtml } from "../item-summary.js";
import { rollReikiSurge } from "./reiki.js";
import { getDamageTypeLabel, toSafeInteger } from "./damage-eval.js";
import { bindChatCardActions, registerChatMessageHook } from "../../../ui/chat/hooks.js";
import { CAST_FLAG, SYSTEM_ID } from "../../../constants.js";
import { registerDamageWhileDying } from "../../../actions/death.js";
import { areaDamageMultiplier } from "../../../rules/ability-rules.js";
import { DAMAGE_FLAG } from "./damage.js";
import { computeDamageApplication, computeSoak, normalizeDamageTypeKey } from "../../../rules/damage.js";
export const SOCKET_NAME = `system.${SYSTEM_ID}`;
const resolveUuid = (uuid) => {
    if (!uuid)
        return null;
    try {
        const doc = fromUuidSync(uuid);
        if (!doc)
            return null;
        return doc.documentName === "Actor" ? doc : doc.actor ?? null;
    }
    catch (_error) {
        return null;
    }
};
const buildResultContent = (targetActor, request, application) => {
    const actorName = String(targetActor?.name ?? "-");
    const rows = application.byType
        .map((entry) => {
        const label = getDamageTypeLabel(entry.type);
        const resistance = entry.resistance > 0 ? ` − ${entry.resistance}` : "";
        const ignored = entry.ignored > 0 ? ` <span class="rmrpg-damage-result-piercing">(${escapeHtml(localize("RMRPG.Attack.PiercingIgnored", { value: entry.ignored }))})</span>` : "";
        return `<li><span>${escapeHtml(label)}</span><span>${entry.raw}${resistance} = <strong>${entry.final}</strong>${ignored}</span></li>`;
    })
        .join("");
    const multiplierLine = Math.abs(request.multiplier - 1) > 0.0001
        ? `<div class="rmrpg-damage-result-line">${escapeHtml(localize("RMRPG.Attack.MultiplierApplied", { value: request.multiplier }))}</div>`
        : "";
    const soakLine = application.soak > 0
        ? `<div class="rmrpg-damage-result-line">${escapeHtml(localize("RMRPG.Attack.SoakApplied", { value: application.soak }))}</div>`
        : "";
    const tempLine = application.absorbedByTemp > 0
        ? `<div class="rmrpg-damage-result-line">${escapeHtml(localize("RMRPG.Attack.TempAbsorbed", { value: application.absorbedByTemp, before: application.tempBefore, after: application.tempAfter }))}</div>`
        : "";
    const summary = localize("RMRPG.Attack.DamageTaken", { name: actorName, damage: application.hpDamage });
    return `
    <article class="rmrpg-damage-result-card">
      <div class="rmrpg-damage-result-summary">${escapeHtml(summary)}</div>
      <div class="rmrpg-damage-result-source">${escapeHtml(request.sourceLabel)}</div>
      ${multiplierLine}
      <ul class="rmrpg-damage-result-types">${rows}</ul>
      ${soakLine}
      ${tempLine}
      <div class="rmrpg-damage-result-resource">${escapeHtml(localize("RMRPG.Actor.HitPoints"))}: ${application.hpBefore} → ${application.hpAfter}</div>
    </article>
  `;
};
/** Aplica o dano diretamente (quem chama precisa ter permissão de dono sobre o alvo). */
export const applyDamageToActor = async (targetActor, request) => {
    if (!targetActor)
        return null;
    const system = targetActor.system ?? {};
    const resistance = system.resistance ?? {};
    const application = computeDamageApplication({
        parts: request.parts.map((part) => ({ type: normalizeDamageTypeKey(part.type), amount: toSafeInteger(part.amount, 0) })),
        multiplier: request.multiplier,
        resistances: {
            physical: toSafeInteger(resistance.physical, 0),
            elemental: toSafeInteger(resistance.elemental, 0),
            mental: toSafeInteger(resistance.mental, 0),
            deteriorating: toSafeInteger(resistance.deteriorating, 0)
        },
        piercing: request.piercing,
        soak: request.soak ? computeSoak(toSafeInteger(system.rank?.bonus, 0)) : 0,
        hp: toSafeInteger(system.hp?.value, 0),
        tempHp: toSafeInteger(system.hp?.temp, 0)
    });
    await targetActor.update({
        "system.hp.value": application.hpAfter,
        "system.hp.temp": application.tempAfter
    });
    const sourceActor = resolveUuid(request.sourceActorUuid);
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sourceActor ?? targetActor }),
        content: buildResultContent(targetActor, request, application)
    });
    // Dano enquanto faz Checagens de Morte: falha instantânea.
    if (application.hpBefore <= 0 && application.afterSoak > 0) {
        await registerDamageWhileDying(targetActor);
    }
    // Absorver é uma opção do Surto de Reiki: exige a checagem de reiki do alvo.
    if (request.soak) {
        await rollReikiSurge({ actor: targetActor });
    }
    return application;
};
const getActiveGM = () => {
    const users = game.users;
    return users?.activeGM ?? users?.find?.((user) => user.isGM && user.active) ?? null;
};
/** Aplica o dano localmente se possível; senão pede ao Mestre ativo (via socket). */
export const requestApplyDamage = async (targetActor, request) => {
    if (!targetActor)
        return;
    if (targetActor.isOwner) {
        await applyDamageToActor(targetActor, request);
        return;
    }
    const gm = getActiveGM();
    if (!gm) {
        ui.notifications?.warn(localize("RMRPG.Attack.NoActiveGM"));
        return;
    }
    game.socket?.emit(SOCKET_NAME, { type: "applyDamage", payload: request, userId: String(game.user?.id ?? "") });
    ui.notifications?.info(localize("RMRPG.Attack.SentToGM", { name: targetActor.name }));
};
export const registerDamageSocket = () => {
    game.socket?.on(SOCKET_NAME, async (message) => {
        if (message?.type !== "applyDamage")
            return;
        const gm = getActiveGM();
        if (!gm || gm.id !== game.user?.id)
            return;
        const target = resolveUuid(String(message.payload?.targetUuid ?? ""));
        if (!target)
            return;
        await applyDamageToActor(target, message.payload);
    });
};
/** Alvos: tokens marcados; se nenhum, tokens controlados. Sem duplicar atores. */
const collectDamageTargets = () => {
    const targeted = Array.from(game.user?.targets ?? []);
    const tokens = targeted.length ? targeted : canvas?.tokens?.controlled ?? [];
    const seen = new Set();
    const actors = [];
    for (const token of tokens) {
        const actor = token?.actor;
        const uuid = String(actor?.uuid ?? "");
        if (!actor || seen.has(uuid))
            continue;
        seen.add(uuid);
        actors.push(actor);
    }
    return actors;
};
const readCardFlag = (chatItem, root) => {
    const flag = chatItem?.getFlag?.(SYSTEM_ID, DAMAGE_FLAG);
    if (flag && Array.isArray(flag.parts))
        return flag;
    // Cartões antigos (antes da Etapa 3): só o total, sem tipo (não reduzido por resistência).
    const total = toSafeInteger(root.dataset.total, 0);
    return { actorUuid: "", sourceLabel: "", parts: [{ type: "none", amount: total }], total, piercing: 0, critical: false };
};
/** Liga os botões do cartão de dano em toda renderização (sobrevive a recarregar a página). */
export const setupDamageCardInteractions = () => {
    registerChatMessageHook("rmrpg-damage-card-actions", (chatItem, html) => {
        const root = html.find(".rmrpg-damage-card").get(0);
        if (!root)
            return;
        bindChatCardActions(root, {
            "damage-soak-toggle": async (event, trigger) => {
                event.preventDefault();
                event.stopPropagation();
                const active = trigger.getAttribute("data-active") !== "true";
                trigger.classList.toggle("is-active", active);
                trigger.setAttribute("data-active", active ? "true" : "false");
            },
            "damage-apply-saves": async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const flag = readCardFlag(chatItem, root);
                const castMessage = flag.areaSave?.messageId ? game.messages?.get(flag.areaSave.messageId) : null;
                const saves = castMessage?.getFlag?.(SYSTEM_ID, CAST_FLAG)?.saves ?? [];
                const valid = saves.filter((save) => save.uuid && save.outcome);
                if (!valid.length) {
                    ui.notifications?.warn(localize("RMRPG.Attack.NoSavesYet"));
                    return;
                }
                for (const save of valid) {
                    const target = resolveUuid(save.uuid);
                    if (!target)
                        continue;
                    const multiplier = areaDamageMultiplier(save.outcome, { destructive: Boolean(flag.areaSave?.destructive) });
                    if (multiplier <= 0) {
                        ui.notifications?.info(localize("RMRPG.Attack.SaveAvoided", { name: save.name }));
                        continue;
                    }
                    await requestApplyDamage(target, {
                        targetUuid: save.uuid,
                        sourceActorUuid: flag.actorUuid,
                        sourceLabel: flag.sourceLabel,
                        parts: flag.parts.map((part) => ({ type: normalizeDamageTypeKey(part.type), amount: toSafeInteger(part.amount, 0) })),
                        multiplier,
                        piercing: toSafeInteger(flag.piercing, 0),
                        soak: false
                    });
                }
            },
            "damage-apply": async (event, trigger) => {
                event.preventDefault();
                event.stopPropagation();
                const targets = collectDamageTargets();
                if (!targets.length) {
                    ui.notifications.error(localize("RMRPG.Errors.SelectOneOrMoreTargets"));
                    return;
                }
                const flag = readCardFlag(chatItem, root);
                const multiplier = Number(trigger.dataset.mult ?? 1);
                const soak = root.querySelector("[data-action='damage-soak-toggle']")?.getAttribute("data-active") === "true";
                for (const target of targets) {
                    await requestApplyDamage(target, {
                        targetUuid: String(target.uuid ?? ""),
                        sourceActorUuid: flag.actorUuid,
                        sourceLabel: flag.sourceLabel || String(chatItem?.speaker?.alias ?? ""),
                        parts: flag.parts.map((part) => ({ type: normalizeDamageTypeKey(part.type), amount: toSafeInteger(part.amount, 0) })),
                        multiplier: Number.isFinite(multiplier) ? multiplier : 1,
                        piercing: toSafeInteger(flag.piercing, 0),
                        soak
                    });
                }
                // Absorver vale para um único dano: desliga após aplicar.
                const soakButton = root.querySelector("[data-action='damage-soak-toggle']");
                soakButton?.classList.remove("is-active");
                soakButton?.setAttribute("data-active", "false");
            }
        });
    });
};
