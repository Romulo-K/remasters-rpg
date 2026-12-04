import { isCharacterActor } from "../actors/kinds.js";
import { Roll } from "../foundry/compat.js";
import { localize } from "../sheets/global-functions/utils.js";
import { openFormDialog } from "../ui/dialogs/form-dialog.js";
import { healHp, maxPausesPerDay, MEDITATION_REIKI, pauseHealing, restDiceCount } from "../rules/rest.js";
import { postNotice } from "./notice.js";
import { applyRotting } from "../rules/condition-effects.js";
import { readActorConditions, removeCondition } from "./conditions.js";
const REST_ENDS_CONDITIONS = ["drenado", "fadigado"];
const getVigor = (actor) => Math.floor(Number(actor?.system?.derived?.vigor ?? 0));
const getRankBonus = (actor) => Math.floor(Number(actor?.system?.rank?.bonus ?? 0));
/** Descanso (~8 h): d6s de HP iguais ao Vigor (metade em local inseguro) e todas as cargas de reiki. */
export const performRest = async (actor) => {
    if (!actor)
        return;
    const safe = await openFormDialog({
        title: localize("RMRPG.Rest.Rest.Title"),
        content: `
      <form class="rmrpg-dialog-form">
        <p>${localize("RMRPG.Rest.Rest.Description")}</p>
        <div class="form-group">
          <label>${localize("RMRPG.Rest.Rest.SafeLocation")}</label>
          <input type="checkbox" name="safe" checked />
        </div>
      </form>`,
        submitButton: { key: "rest", label: localize("RMRPG.Rest.Rest.Name"), icon: "<i class='fas fa-bed'></i>" },
        submit: (html) => Boolean(html.find("[name='safe']").prop("checked"))
    });
    if (safe === null)
        return;
    const dice = restDiceCount(getVigor(actor), safe);
    const roll = dice > 0 ? await new Roll(`${dice}d6`).evaluate() : null;
    const rolled = Math.max(0, Math.floor(Number(roll?.total ?? 0)));
    // Apodrecimento reduz a cura (no 4º grau ela vira dano deteriorante).
    const rotting = applyRotting(rolled, readActorConditions(actor));
    const healed = rotting.heal;
    const hp = actor.system?.hp ?? {};
    const before = Math.floor(Number(hp.value ?? 0));
    const after = rotting.damage > 0 ? Math.max(0, before - rotting.damage) : healHp(before, Number(hp.max ?? 0), healed);
    const updates = { "system.hp.value": after };
    const lines = [
        { label: localize("RMRPG.Rest.HealRoll"), value: dice > 0 ? `${dice}d6 = ${healed}` : "0" },
        { label: localize("RMRPG.Actor.HitPoints"), value: `${before} → ${after}/${hp.max}` }
    ];
    if (isCharacterActor(actor)) {
        const reiki = actor.system?.player?.reiki ?? {};
        updates["system.player.reiki.current"] = Number(reiki.max ?? 0);
        updates["system.player.rest.pausesUsed"] = 0;
        lines.push({ label: localize("RMRPG.Actor.Player.ReikiCharges"), value: `${reiki.current} → ${reiki.max}/${reiki.max}` });
    }
    if (rolled !== healed || rotting.damage) {
        lines.push({ label: localize("RMRPG.Conditions.Names.apodrecimento"), value: rotting.damage ? `−${rotting.damage}` : `${rolled} → ${healed}` });
    }
    await actor.update(updates);
    // Drenado e Fadigado duram até um Descanso.
    for (const id of REST_ENDS_CONDITIONS)
        await removeCondition(actor, id);
    await postNotice(actor, {
        title: localize("RMRPG.Rest.Rest.Name"),
        subtitle: safe ? localize("RMRPG.Rest.Rest.Safe") : localize("RMRPG.Rest.Rest.Unsafe"),
        description: localize("RMRPG.Rest.Rest.Reminder"),
        lines,
        cardClass: "rmrpg-rest-card"
    });
};
/** Pausa (~10 min): recupera Vigor + BR de HP; até BR pausas por dia. */
export const performPause = async (actor) => {
    if (!actor)
        return;
    const br = getRankBonus(actor);
    const used = Math.floor(Number(actor.system?.player?.rest?.pausesUsed ?? 0));
    const limit = maxPausesPerDay(br);
    if (isCharacterActor(actor) && used >= limit) {
        ui.notifications?.warn(localize("RMRPG.Rest.Pause.Limit"));
        return;
    }
    const base = pauseHealing(getVigor(actor), br);
    const rotting = applyRotting(base, readActorConditions(actor));
    const amount = rotting.heal;
    const hp = actor.system?.hp ?? {};
    const before = Math.floor(Number(hp.value ?? 0));
    const after = rotting.damage > 0 ? Math.max(0, before - rotting.damage) : healHp(before, Number(hp.max ?? 0), amount);
    const updates = { "system.hp.value": after };
    const lines = [
        { label: localize("RMRPG.Rest.Pause.Healing"), value: amount },
        { label: localize("RMRPG.Actor.HitPoints"), value: `${before} → ${after}/${hp.max}` }
    ];
    if (isCharacterActor(actor)) {
        updates["system.player.rest.pausesUsed"] = used + 1;
        lines.push({ label: localize("RMRPG.Rest.Pause.Used"), value: `${used + 1}/${limit}` });
    }
    await actor.update(updates);
    await postNotice(actor, { title: localize("RMRPG.Rest.Pause.Name"), lines, cardClass: "rmrpg-rest-card" });
};
/** Meditação (~10 min): recupera uma carga de reiki. */
export const performMeditation = async (actor) => {
    if (!actor || !isCharacterActor(actor))
        return;
    const reiki = actor.system?.player?.reiki ?? {};
    const current = Math.floor(Number(reiki.current ?? 0));
    const max = Math.floor(Number(reiki.max ?? 0));
    if (current >= max) {
        ui.notifications?.info(localize("RMRPG.Rest.Meditation.Full"));
        return;
    }
    const next = Math.min(max, current + MEDITATION_REIKI);
    await actor.update({ "system.player.reiki.current": next });
    await postNotice(actor, {
        title: localize("RMRPG.Rest.Meditation.Name"),
        lines: [{ label: localize("RMRPG.Actor.Player.ReikiCharges"), value: `${current} → ${next}/${max}` }],
        cardClass: "rmrpg-rest-card"
    });
};
