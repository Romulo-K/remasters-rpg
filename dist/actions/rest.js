import { localize } from "../sheets/global-functions/utils.js";
import { openFormDialog } from "../ui/dialogs/form-dialog.js";
import { healHp, maxPausesPerDay, MEDITATION_REIKI, pauseHealing, restDiceCount } from "../rules/rest.js";
import { postNotice } from "./notice.js";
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
    const healed = Math.max(0, Math.floor(Number(roll?.total ?? 0)));
    const hp = actor.system?.hp ?? {};
    const before = Math.floor(Number(hp.value ?? 0));
    const after = healHp(before, Number(hp.max ?? 0), healed);
    const updates = { "system.hp.value": after };
    const lines = [
        { label: localize("RMRPG.Rest.HealRoll"), value: dice > 0 ? `${dice}d6 = ${healed}` : "0" },
        { label: localize("RMRPG.Actor.HitPoints"), value: `${before} → ${after}/${hp.max}` }
    ];
    if (actor.type === "player") {
        const reiki = actor.system?.player?.reiki ?? {};
        updates["system.player.reiki.current"] = Number(reiki.max ?? 0);
        updates["system.player.rest.pausesUsed"] = 0;
        lines.push({ label: localize("RMRPG.Actor.Player.ReikiCharges"), value: `${reiki.current} → ${reiki.max}/${reiki.max}` });
    }
    await actor.update(updates);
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
    if (actor.type === "player" && used >= limit) {
        ui.notifications?.warn(localize("RMRPG.Rest.Pause.Limit"));
        return;
    }
    const amount = pauseHealing(getVigor(actor), br);
    const hp = actor.system?.hp ?? {};
    const before = Math.floor(Number(hp.value ?? 0));
    const after = healHp(before, Number(hp.max ?? 0), amount);
    const updates = { "system.hp.value": after };
    const lines = [
        { label: localize("RMRPG.Rest.Pause.Healing"), value: amount },
        { label: localize("RMRPG.Actor.HitPoints"), value: `${before} → ${after}/${hp.max}` }
    ];
    if (actor.type === "player") {
        updates["system.player.rest.pausesUsed"] = used + 1;
        lines.push({ label: localize("RMRPG.Rest.Pause.Used"), value: `${used + 1}/${limit}` });
    }
    await actor.update(updates);
    await postNotice(actor, { title: localize("RMRPG.Rest.Pause.Name"), lines, cardClass: "rmrpg-rest-card" });
};
/** Meditação (~10 min): recupera uma carga de reiki. */
export const performMeditation = async (actor) => {
    if (!actor || actor.type !== "player")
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
