import { sendCastAbilityToChat } from "./chat.js";
import { bindDataActions, toggleExpandedRow } from "../../../ui/events/data-action-router.js";
import { getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
export const bindPlayerAbilityListeners = (sheet, html) => {
    const abilitiesRoot = html.find("[data-tab='abilities']");
    const root = abilitiesRoot.get(0);
    if (!root)
        return;
    bindDataActions(root, {
        "add-ability": async (event) => {
            event.preventDefault();
            if (sheet.actor.type !== "player")
                return;
            const created = await sheet.actor.createEmbeddedDocuments("Item", [
                {
                    name: game.i18n.localize("RMRPG.Actor.Abilities.NewName"),
                    type: "ability"
                }
            ]);
            const ability = created?.[0];
            if (ability) {
                ability.sheet?.render(true);
            }
        },
        "item-toggle-details": (event, trigger) => {
            event.preventDefault();
            toggleExpandedRow(trigger, ".ability-row");
        },
        "ability-cast": async (event) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event);
            if (!item)
                return;
            await sendCastAbilityToChat(sheet, item);
        }
    });
    abilitiesRoot.find("[data-action='casting-attr']").on("change", async (event) => {
        event.preventDefault();
        if (sheet.actor.type !== "player")
            return;
        const value = String(event.currentTarget?.value ?? "mente");
        await sheet.actor.update({ "system.player.casting.attribute": value });
    });
};
