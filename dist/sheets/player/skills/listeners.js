import { isCharacterActor } from "../../../actors/kinds.js";
import { localize } from "../../global-functions/utils.js";
import { getAttributeLabel } from "../../actor/helpers.js";
import { openSkillSettings } from "./dialogs.js";
import { confirmDialog } from "../../../ui/dialogs/form-dialog.js";
import { escapeHtml } from "../../../utils/text.js";
import { runCheckFlow } from "../rolls/flow.js";
import { conditionModifiersFor } from "../../../actions/condition-modifiers.js";
import { createModifier, createSurgeModifier, REIKI_SURGE_MODIFIER_KEY } from "../rolls/modifiers.js";
import { OVERLOADED_PENALTY, PHYSICAL_ATTRIBUTES } from "../../../rules/encumbrance.js";
export const bindPlayerSkillListeners = (sheet, html) => {
    html.find("[data-action='roll-skill']").on("click", async (event) => {
        event.preventDefault();
        const button = event.currentTarget;
        const label = String(button.dataset.label ?? "");
        const row = button.closest(".skill-row");
        const attribute = String(row?.querySelector(".skill-attribute-select")?.value ?? button.dataset.attr ?? "");
        const bonus = Number(button.dataset.bonus ?? 0);
        if (!attribute)
            return;
        const trained = Boolean(row?.querySelector(".skill-trained-toggle")?.checked);
        const rankBonus = Number(sheet.actor.system.rank?.bonus ?? 0);
        const attributeValue = Number(sheet.actor.system.attributes?.[attribute]?.value ?? 0);
        const modifiers = [
            createModifier({
                key: "attribute",
                name: getAttributeLabel(attribute),
                kind: "attribute",
                value: attributeValue
            }),
            createModifier({
                key: "skill-bonus",
                name: localize("RMRPG.Dialogs.Roll.SkillBonus"),
                kind: "training",
                value: bonus,
                checked: bonus !== 0
            }),
            createModifier({
                key: "rank-bonus",
                name: localize("RMRPG.Actor.RankBonus"),
                kind: "rank",
                value: rankBonus,
                checked: trained
            }),
            createSurgeModifier(sheet.actor)
        ];
        // Sobrecarregado: −2 situacional em testes simples com atributos físicos (livro, Condições Especiais).
        if (sheet.actor.system.encumbrance?.overloaded && PHYSICAL_ATTRIBUTES.has(attribute)) {
            modifiers.push(createModifier({
                key: "overloaded",
                name: localize("RMRPG.Conditions.Overloaded"),
                kind: "situational",
                value: OVERLOADED_PENALTY
            }));
        }
        // Condições (Cego, Medo, Surdo, Dormindo, Marcado…).
        modifiers.push(...conditionModifiersFor(sheet.actor, { type: "skill", attribute, skillKey: String(button.dataset.key ?? "") }));
        const title = localize("RMRPG.Dialogs.Roll.Title", { label: label || localize("RMRPG.Actor.Skills.Title") });
        await runCheckFlow({
            actor: sheet.actor,
            label: label || localize("RMRPG.Actor.Skills.Title"),
            dialogTitle: title,
            modifiers,
            reikiSurge: {
                sheet,
                triggerModifierKey: REIKI_SURGE_MODIFIER_KEY
            }
        });
    });
    html.find("[data-action='edit-skills']").on("click", async (event) => {
        event.preventDefault();
        await openSkillSettings(sheet);
    });
    html.find("[data-action='add-skill']").on("click", async (event) => {
        event.preventDefault();
        if (!isCharacterActor(sheet.actor))
            return;
        const skills = sheet.actor.system.player?.skills ?? {};
        const custom = Array.isArray(skills.custom) ? [...skills.custom] : [];
        const id = `custom-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        custom.push({
            id,
            label: localize("RMRPG.Actor.Skills.CustomDefault"),
            attribute: "mente",
            trained: false,
            bonus: 0
        });
        await sheet.actor.update({ "system.player.skills.custom": custom });
    });
    html.find("[data-action='remove-skill']").on("click", async (event) => {
        event.preventDefault();
        if (!isCharacterActor(sheet.actor))
            return;
        const index = Number(event.currentTarget.dataset.index);
        if (!Number.isFinite(index) || index < 0)
            return;
        const skills = sheet.actor.system.player?.skills ?? {};
        const custom = Array.isArray(skills.custom) ? [...skills.custom] : [];
        if (index >= custom.length)
            return;
        const name = String(event.currentTarget.dataset.label ?? custom[index]?.label ?? "");
        const confirmed = await confirmDialog(localize("RMRPG.Actor.Skills.Remove"), `<p>${game.i18n.format("RMRPG.Actor.Skills.RemoveConfirm", { name: escapeHtml(name) })}</p>`);
        if (!confirmed)
            return;
        custom.splice(index, 1);
        await sheet.actor.update({ "system.player.skills.custom": custom });
    });
};
