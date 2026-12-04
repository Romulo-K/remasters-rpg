import { openDefenseDialog, openDerivedDialog, openHpDialog, openReikiDialog, openResistanceDialog } from "../dialogs.js";
import { bindDataActions } from "../../../ui/events/data-action-router.js";
export const bindActorDialogActions = (sheet, html) => {
    const root = html.get(0);
    if (!root)
        return;
    bindDataActions(root, {
        "set-defense": async (event) => {
            event.preventDefault();
            await openDefenseDialog(sheet);
        },
        "set-derived": async (event) => {
            event.preventDefault();
            await openDerivedDialog(sheet);
        },
        "set-resistance": async (event) => {
            event.preventDefault();
            await openResistanceDialog(sheet);
        },
        "set-hp": async (event) => {
            event.preventDefault();
            await openHpDialog(sheet);
        },
        "set-reiki": async (event) => {
            event.preventDefault();
            await openReikiDialog(sheet);
        },
        "roll-derived": async (event, trigger) => {
            event.preventDefault();
            const derived = String(trigger.dataset.derived ?? "");
            if (!derived)
                return;
            await sheet.actor.rollDerived(derived);
        },
        "item-open": async (event, trigger) => {
            event.preventDefault();
            const id = String(trigger.dataset.id ?? "");
            if (!id)
                return;
            const item = sheet.actor.items?.get(id);
            if (!item)
                return;
            item.sheet?.render({ force: true });
        }
    });
};
