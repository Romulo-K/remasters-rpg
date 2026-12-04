import { isCharacterActor } from "../../../actors/kinds.js";
import { clampInteger } from "../../global-functions/utils.js";
import { MAX_PROTAGONISM_POINTS } from "../../actor/config.js";
import { rollReikiSurge } from "../rolls/reiki.js";
import { openProtagonismDialog } from "../../../actions/protagonism.js";
import { performMeditation, performPause, performRest } from "../../../actions/rest.js";
export const bindPlayerReikiListeners = (sheet, html) => {
    html.find("[data-action='roll-reiki']").on("click", async (event) => {
        event.preventDefault();
        await rollReikiSurge(sheet);
    });
    html.find("[data-action='set-protagonism']").on("click", async (event) => {
        event.preventDefault();
        if (!isCharacterActor(sheet.actor))
            return;
        const value = clampInteger(Number(event.currentTarget.dataset.value), 0, MAX_PROTAGONISM_POINTS);
        await sheet.actor.update({ "system.player.protagonismPoints": value });
    });
    html.find("[data-action='set-protagonism']").on("contextmenu", async (event) => {
        event.preventDefault();
        if (!isCharacterActor(sheet.actor))
            return;
        const current = clampInteger(Number(sheet.actor.system.player?.protagonismPoints ?? 1), 0, MAX_PROTAGONISM_POINTS);
        await sheet.actor.update({ "system.player.protagonismPoints": Math.max(0, current - 1) });
    });
    html.find("[data-action='use-protagonism']").on("click", async (event) => {
        event.preventDefault();
        await openProtagonismDialog(sheet.actor);
    });
    html.find("[data-action='rest-full']").on("click", async (event) => {
        event.preventDefault();
        await performRest(sheet.actor);
    });
    html.find("[data-action='rest-pause']").on("click", async (event) => {
        event.preventDefault();
        await performPause(sheet.actor);
    });
    html.find("[data-action='rest-meditate']").on("click", async (event) => {
        event.preventDefault();
        await performMeditation(sheet.actor);
    });
};
