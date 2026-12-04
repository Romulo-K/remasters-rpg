import { isCharacterActor } from "../../../actors/kinds.js";
import { endActiveAbility, sendCastAbilityToChat } from "./chat.js";
import { bindDataActions, getTabContentRoot, toggleExpandedRow } from "../../../ui/events/data-action-router.js";
import { confirmDeleteItem, getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
export const bindPlayerAbilityListeners = (sheet, html) => {
    const root = getTabContentRoot(html, "abilities");
    if (!root)
        return;
    bindDataActions(root, {
        "add-ability": async (event) => {
            event.preventDefault();
            if (!isCharacterActor(sheet.actor))
                return;
            const created = await sheet.actor.createEmbeddedDocuments("Item", [
                {
                    name: game.i18n.localize("RMRPG.Actor.Abilities.NewName"),
                    type: "ability"
                }
            ]);
            const ability = created?.[0];
            if (ability) {
                ability.sheet?.render({ force: true });
            }
        },
        "item-toggle-details": (event, trigger) => {
            event.preventDefault();
            toggleExpandedRow(trigger, ".ability-row");
        },
        "ability-cast": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await sendCastAbilityToChat(sheet, item);
        },
        "ability-end": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await endActiveAbility(item);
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
        }
    });
    root.querySelectorAll("[data-action='casting-attr']").forEach((select) => {
        select.addEventListener("change", async (event) => {
            event.preventDefault();
            if (!isCharacterActor(sheet.actor))
                return;
            const value = String(select.value ?? "mente");
            await sheet.actor.update({ "system.player.casting.attribute": value });
        });
    });
};
