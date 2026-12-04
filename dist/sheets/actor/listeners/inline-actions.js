import { isCharacterActor } from "../../../actors/kinds.js";
import { bindPlayerListeners } from "../../player/listeners.js";
import { bindNpcListeners } from "../../npc/sheet.js";
import { bindSummonListeners } from "../../summon/sheet.js";
import { bindInlineIntegerInput } from "../inputs.js";
import { ATTRIBUTE_CONFIG } from "../config.js";
import { clampInteger } from "../../global-functions/utils.js";
export const bindActorInlineActions = (sheet, html) => {
    bindInlineIntegerInput(sheet, html, "[data-action='inline-hp-value']", async (value) => {
        const hpMax = Math.max(1, Math.floor(Number(sheet.actor.system.hp?.max ?? 1)));
        await sheet.actor.update({ "system.hp.value": clampInteger(value, 0, hpMax) });
    });
    bindInlineIntegerInput(sheet, html, "[data-action='inline-hp-temp']", async (value) => {
        await sheet.actor.update({ "system.hp.temp": Math.max(0, value) });
    });
    bindInlineIntegerInput(sheet, html, "[data-action='inline-reiki-current']", async (value) => {
        const reikiMax = Math.max(0, Math.floor(Number(sheet.actor.system.player?.reiki?.max ?? 0)));
        await sheet.actor.update({ "system.player.reiki.current": clampInteger(value, 0, reikiMax) });
    });
    for (const attribute of ATTRIBUTE_CONFIG) {
        bindInlineIntegerInput(sheet, html, `[data-action='inline-attribute-value'][data-attribute='${attribute.key}']`, async (value) => {
            await sheet.actor.update({ [`system.attributes.${attribute.key}.value`]: value });
        });
    }
    // PJ, PN e Aliado compartilham treinamentos, Reiki, ataques, habilidades e inventário.
    if (isCharacterActor(sheet.actor))
        bindPlayerListeners(sheet, html);
    if (sheet.actor.type === "npc")
        bindNpcListeners(sheet, html);
    if (sheet.actor.type === "summon")
        bindSummonListeners(sheet, html);
    html.find(".equipment-category").each((_, element) => {
        const details = element;
        const key = String(details.dataset.category ?? "");
        if (!key)
            return;
        const stored = sheet.equipmentOpenState[key];
        if (typeof stored === "boolean") {
            details.open = stored;
        }
        else {
            sheet.equipmentOpenState[key] = details.open;
        }
        details.addEventListener("toggle", () => {
            sheet.equipmentOpenState[key] = details.open;
        });
    });
};
