import { isCharacterActor } from "../../../actors/kinds.js";
import { clampInteger } from "../../global-functions/utils.js";
import { ITEM_STATUS_ORDER } from "../../actor/config.js";
import { sendInventoryItemToChat } from "./chat.js";
import { bindDataActions, getTabContentRoot, toggleExpandedRow } from "../../../ui/events/data-action-router.js";
import { confirmDeleteItem, getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
export const bindPlayerInventoryListeners = (sheet, html) => {
    const root = getTabContentRoot(html, "inventory");
    if (!root)
        return;
    bindDataActions(root, {
        "item-qty": async (event, trigger) => {
            event.preventDefault();
            const delta = Number(trigger.dataset.delta ?? 0);
            if (!Number.isFinite(delta) || delta === 0)
                return;
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            const current = Number(item.system?.quantity ?? 0);
            const next = clampInteger(current + delta, 0, 9999);
            await item.update({ "system.quantity": next });
        },
        "item-status": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            const rawStatus = String(item.system?.status ?? "stowed");
            const currentIndex = ITEM_STATUS_ORDER.indexOf(rawStatus);
            const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % ITEM_STATUS_ORDER.length;
            const nextStatus = ITEM_STATUS_ORDER[nextIndex];
            await item.update({ "system.status": nextStatus });
        },
        "item-delete": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            const confirmed = await confirmDeleteItem(item, {
                titleKey: "RMRPG.Actor.Inventory.DeleteConfirmTitle",
                bodyKey: "RMRPG.Actor.Inventory.DeleteConfirmBody"
            });
            if (!confirmed)
                return;
            await item.delete();
        },
        "category-add": async (event, trigger) => {
            event.preventDefault();
            event.stopPropagation();
            if (!isCharacterActor(sheet.actor))
                return;
            const category = String(trigger.dataset.category ?? "");
            if (!category)
                return;
            await sheet.actor.createEmbeddedDocuments("Item", [
                {
                    name: game.i18n.localize("RMRPG.Actor.Inventory.NewItem"),
                    type: category
                }
            ]);
        },
        "category-search": (event) => {
            event.preventDefault();
            event.stopPropagation();
        },
        "item-toggle-details": (event, trigger) => {
            event.preventDefault();
            toggleExpandedRow(trigger, ".equipment-row");
        },
        "item-chat": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await sendInventoryItemToChat(sheet, item);
        }
    });
};
