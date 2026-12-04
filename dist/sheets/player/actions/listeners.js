import { isCharacterActor } from "../../../actors/kinds.js";
import { localize } from "../../global-functions/utils.js";
import { rollDamageWithDialog } from "../rolls/damage.js";
import { runCheckFlow } from "../rolls/flow.js";
import { createModifier, createSurgeModifier, REIKI_SURGE_MODIFIER_KEY } from "../rolls/modifiers.js";
import { bindDataActions } from "../../../ui/events/data-action-router.js";
import { getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
import { clearOscillating, reloadWeapon, rollWeaponAttack } from "../../../actions/attack.js";
const ACTION_CREATE_MAP = {
    attack: {
        tag: "ataque",
        nameKey: "RMRPG.Actor.Actions.NewAttack",
        cost: "1"
    },
    action: {
        tag: "acao",
        nameKey: "RMRPG.Actor.Actions.NewAction",
        cost: "1"
    },
    reaction: {
        tag: "reacao",
        nameKey: "RMRPG.Actor.Actions.NewReaction",
        cost: "reaction"
    }
};
export const bindPlayerActionListeners = (sheet, html) => {
    const root = html.get(0);
    if (!root)
        return;
    bindDataActions(root, {
        "action-item-delete": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await item.delete();
        },
        "action-item-draw": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await item.update({ "system.status": "hand" });
        },
        "action-item-sheathe": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await item.update({ "system.status": "stowed" });
            await clearOscillating(item);
        },
        "action-item-drop": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item)
                return;
            await item.update({ "system.status": "dropped" });
            await clearOscillating(item);
        },
        "weapon-reload": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item || item.type !== "weapon")
                return;
            await reloadWeapon(item);
        },
        "weapon-grip-toggle": async (event, trigger) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event, trigger);
            if (!item || item.type !== "weapon")
                return;
            const current = String(item.system?.weapon?.grip ?? "one");
            await item.update({ "system.weapon.grip": current === "two" ? "one" : "two" });
        },
        "roll-unarmed": async (event) => {
            event.preventDefault();
            await rollWeaponAttack({ actor: sheet.actor, item: null, sheet });
        },
        "roll-unarmed-damage": async (event, trigger) => {
            event.preventDefault();
            await rollDamageWithDialog({
                actor: sheet.actor,
                unarmed: true,
                critical: String(trigger.dataset.critical ?? "") === "true",
                sourceLabel: localize("RMRPG.Attack.Unarmed")
            });
        },
        "roll-attack": async (event, trigger) => {
            event.preventDefault();
            const id = String(trigger.dataset.id ?? "");
            const isPra = String(trigger.dataset.pra ?? "") === "true";
            const damageFormula = String(trigger.dataset.damageFormula ?? "").trim();
            const item = id ? sheet.actor.items?.get(id) : null;
            if (item?.type === "weapon") {
                await rollWeaponAttack({ actor: sheet.actor, item, sheet, manualPra: isPra });
                return;
            }
            const modifiers = [];
            {
                const mod = Number(trigger.dataset.mod ?? 0);
                modifiers.push(createModifier({
                    key: "attack-mod",
                    name: localize("RMRPG.Dialogs.Roll.AttackBonus"),
                    kind: "untyped",
                    value: mod
                }));
            }
            if (isPra) {
                modifiers.push(createModifier({
                    key: "pra",
                    name: localize("RMRPG.Actor.Actions.PraPenalty"),
                    kind: "untyped",
                    value: -5
                }));
            }
            modifiers.push(createSurgeModifier(sheet.actor));
            const title = localize("RMRPG.Dialogs.Roll.Title", {
                label: item?.name ?? localize("RMRPG.Actor.Actions.Attacks")
            });
            await runCheckFlow({
                actor: sheet.actor,
                label: item ? `${item.name}` : localize("RMRPG.Actor.Actions.Attacks"),
                dialogTitle: title,
                modifiers,
                useTargetDc: true,
                damageButton: damageFormula && damageFormula !== "0"
                    ? {
                        formula: damageFormula,
                        itemName: String(item?.name ?? ""),
                        itemId: String(item?.id ?? "")
                    }
                    : null,
                reikiSurge: {
                    sheet,
                    triggerModifierKey: REIKI_SURGE_MODIFIER_KEY
                }
            });
        },
        "roll-damage": async (event, trigger) => {
            event.preventDefault();
            const id = String(trigger.dataset.id ?? "");
            const formula = String(trigger.dataset.formula ?? "").trim();
            const multiplier = Number(trigger.dataset.damageMultiplier ?? 1);
            const item = id ? sheet.actor.items?.get(id) : null;
            if (!formula && item?.type !== "weapon")
                return;
            await rollDamageWithDialog({
                actor: sheet.actor,
                item,
                fallbackFormula: formula,
                itemName: String(item?.name ?? ""),
                sourceLabel: item ? `${item.name}` : localize("RMRPG.Actor.Actions.Damage"),
                critical: multiplier >= 2,
                criticalMultiplier: Number.isFinite(multiplier) ? multiplier : 1
            });
        },
        "action-item-add": async (event, trigger) => {
            event.preventDefault();
            if (!isCharacterActor(sheet.actor))
                return;
            const group = String(trigger.dataset.group ?? "");
            const config = ACTION_CREATE_MAP[group];
            if (!config)
                return;
            const itemData = {
                name: localize(config.nameKey),
                type: "acao",
                system: {
                    action: {
                        cost: config.cost
                    }
                }
            };
            if (config.tag && config.tag !== "acao") {
                itemData.system.tags = [config.tag];
            }
            const created = await sheet.actor.createEmbeddedDocuments("Item", [itemData]);
            const item = created?.[0];
            if (item) {
                item.sheet?.render({ force: true });
            }
        }
    });
};
