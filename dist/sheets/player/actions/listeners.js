import { localize, normalizeBonusArray } from "../../global-functions/utils.js";
import { getAttributeLabel } from "../../actor/helpers.js";
import { rollDamageWithDialog } from "../rolls/damage.js";
import { runCheckFlow } from "../rolls/flow.js";
import { bindDataActions } from "../../../ui/events/data-action-router.js";
import { getOwnedItemFromEvent } from "../../../ui/items/owned-item-actions.js";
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
        "action-item-delete": async (event) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event);
            if (!item)
                return;
            await item.delete();
        },
        "action-item-draw": async (event) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event);
            if (!item)
                return;
            await item.update({ "system.status": "hand" });
        },
        "action-item-sheathe": async (event) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event);
            if (!item)
                return;
            await item.update({ "system.status": "stowed" });
        },
        "action-item-drop": async (event) => {
            event.preventDefault();
            const item = getOwnedItemFromEvent(sheet.actor, event);
            if (!item)
                return;
            await item.update({ "system.status": "dropped" });
        },
        "roll-attack": async (event, trigger) => {
            event.preventDefault();
            const id = String(trigger.dataset.id ?? "");
            const isPra = String(trigger.dataset.pra ?? "") === "true";
            const damageFormula = String(trigger.dataset.damageFormula ?? "").trim();
            const item = id ? sheet.actor.items?.get(id) : null;
            const rankBonus = Number(sheet.actor.system.rank?.bonus ?? 0);
            const modifiers = [];
            if (item?.type === "weapon") {
                const hit = item.system?.weapon?.hit ?? {};
                const hitAttr = String(hit.attribute ?? "none");
                const hitAttrValue = hitAttr !== "none" ? Number(sheet.actor.system.attributes?.[hitAttr]?.value ?? 0) : 0;
                if (hitAttr !== "none") {
                    modifiers.push({
                        key: "attribute",
                        name: getAttributeLabel(hitAttr),
                        type: localize("RMRPG.Dialogs.Roll.Types.Attribute"),
                        value: Math.floor(hitAttrValue),
                        checked: true
                    });
                }
                const hitBonuses = normalizeBonusArray(hit.bonuses);
                hitBonuses.forEach((bonus, index) => {
                    const value = Number(bonus?.value ?? 0);
                    const label = String(bonus?.label ?? "").trim();
                    modifiers.push({
                        key: `hit-bonus-${index}`,
                        name: label || localize("RMRPG.Dialogs.Roll.BonusFallback", { index: index + 1 }),
                        type: localize("RMRPG.Dialogs.Roll.Types.Untyped"),
                        value: Math.floor(value),
                        checked: value !== 0
                    });
                });
                modifiers.push({
                    key: "rank-bonus",
                    name: localize("RMRPG.Actor.RankBonus"),
                    type: localize("RMRPG.Dialogs.Roll.Types.Untyped"),
                    value: Math.floor(rankBonus),
                    checked: true
                });
            }
            else {
                const mod = Number(trigger.dataset.mod ?? 0);
                modifiers.push({
                    key: "attack-mod",
                    name: localize("RMRPG.Dialogs.Roll.AttackBonus"),
                    type: localize("RMRPG.Dialogs.Roll.Types.Untyped"),
                    value: Math.floor(mod),
                    checked: true
                });
            }
            if (isPra) {
                modifiers.push({
                    key: "pra",
                    name: localize("RMRPG.Actor.Actions.PraPenalty"),
                    type: localize("RMRPG.Dialogs.Roll.Types.Untyped"),
                    value: -5,
                    checked: true
                });
            }
            if (rankBonus !== 0) {
                modifiers.push({
                    key: "reiki-surge",
                    name: localize("RMRPG.Actor.Reiki.Surge"),
                    type: localize("RMRPG.Dialogs.Roll.Types.State"),
                    value: Math.floor(rankBonus),
                    checked: false
                });
            }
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
                    triggerModifierKey: "reiki-surge"
                }
            });
        },
        "roll-damage": async (event, trigger) => {
            event.preventDefault();
            const id = String(trigger.dataset.id ?? "");
            const formula = String(trigger.dataset.formula ?? "").trim();
            const multiplier = Number(trigger.dataset.damageMultiplier ?? 1);
            if (!formula)
                return;
            const item = id ? sheet.actor.items?.get(id) : null;
            await rollDamageWithDialog({
                actor: sheet.actor,
                item,
                fallbackFormula: formula,
                itemName: String(item?.name ?? ""),
                sourceLabel: item ? `${item.name}` : localize("RMRPG.Actor.Actions.Damage"),
                criticalMultiplier: Number.isFinite(multiplier) ? multiplier : 1
            });
        },
        "action-item-add": async (event, trigger) => {
            event.preventDefault();
            if (sheet.actor.type !== "player")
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
                item.sheet?.render(true);
            }
        }
    });
};
