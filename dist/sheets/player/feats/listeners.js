import { isCharacterActor } from "../../../actors/kinds.js";
import { sendFeatToChat } from "./chat.js";
import { handleFeatDrop } from "./drop.js";
import { bindDataActions, getTabContentRoot, toggleExpandedRow } from "../../../ui/events/data-action-router.js";
import { confirmDeleteItem, getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
export const bindPlayerFeatListeners = (sheet, html) => {
    const root = getTabContentRoot(html, "main");
    if (!root)
        return;
    bindDataActions(root, {
        "add-feat": async (event) => {
            event.preventDefault();
            if (!isCharacterActor(sheet.actor))
                return;
            await sheet.actor.createEmbeddedDocuments("Item", [
                {
                    name: game.i18n.localize("RMRPG.Actor.Feats.NewName"),
                    type: "feat",
                    img: "systems/remasters-rpg/assets/icons/stars-stack.png"
                }
            ]);
        },
        "feat-chat": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await sendFeatToChat(sheet, item);
        },
        "feat-toggle-details": (event, trigger) => {
            event.preventDefault();
            toggleExpandedRow(trigger, ".feat-row");
        },
        "feat-open": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            item.sheet?.render({ force: true });
        },
        "feat-delete": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            const confirmed = await confirmDeleteItem(item, {
                titleKey: "RMRPG.Actor.Feats.DeleteConfirmTitle",
                bodyKey: "RMRPG.Actor.Feats.DeleteConfirmBody"
            });
            if (!confirmed)
                return;
            await item.delete();
        }
    });
    const featDrop = html.find("[data-action='feat-drop']");
    featDrop.on("dragover", (event) => event.preventDefault());
    featDrop.on("drop", async (event) => {
        await handleFeatDrop(sheet, event);
    });
};
