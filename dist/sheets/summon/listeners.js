import { bindDataActions } from "../../ui/events/data-action-router.js";
import { openFormDialog, openSelectPrompt } from "../../ui/dialogs/form-dialog.js";
import { localize } from "../global-functions/utils.js";
import { escapeHtml } from "../player/item-summary.js";
import { canPurchaseTrait, normalizePurchasedTraits, normalizeSummonConfig, SUMMON_TRAIT_MAP, traitCost } from "../../rules/summon.js";
import { commandSummon, reevokeSummon } from "../../actions/summon.js";
import { purchasableTraitGroups, traitChoiceLabel } from "./sheet.js";
const currentRank = (actor) => String(actor.system?.rank?.value ?? "D");
/** Escolhe e compra uma característica (com a escolha, se ela pedir uma). */
const addTrait = async (sheet) => {
    const actor = sheet.actor;
    const config = normalizeSummonConfig(actor._source?.system?.summon);
    const rank = currentRank(actor);
    const groups = purchasableTraitGroups(config, rank, (id) => canPurchaseTrait(config, rank, id));
    const optionsHtml = groups
        .map((group) => `<optgroup label="${escapeHtml(group.group)}">${group.entries
        .map((entry) => `<option value="${entry.id}" ${entry.disabled ? "disabled" : ""}>${escapeHtml(entry.label)}</option>`)
        .join("")}</optgroup>`)
        .join("");
    const id = await openFormDialog({
        title: localize("RMRPG.Summon.AddTrait"),
        width: 520,
        content: `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${localize("RMRPG.Summon.ChooseTrait")}</label>
          <select name="trait">${optionsHtml}</select>
        </div>
        <p class="notes" data-role="trait-summary"></p>
      </form>`,
        render: (html) => {
            const select = html.find("[name='trait']");
            const summary = html.find("[data-role='trait-summary']");
            const update = () => summary.text(localize(`RMRPG.Summon.TraitSummaries.${String(select.val() ?? "")}`));
            select.on("change", update);
            update();
        },
        submit: (html) => String(html.find("[name='trait']").val() ?? "")
    });
    if (!id)
        return;
    const spec = SUMMON_TRAIT_MAP.get(id);
    if (!spec)
        return;
    let choice;
    if (spec.choices?.length) {
        const taken = new Set(config.traits.filter((entry) => entry.id === id).map((entry) => entry.choice));
        const choices = spec.choices
            .filter((value) => !spec.distinctChoice || !taken.has(value))
            .map((value) => ({ value, label: `${traitChoiceLabel(id, value)} (${traitCost(id, value)} PA)` }));
        if (!choices.length) {
            ui.notifications?.warn(localize("RMRPG.Summon.Issues.max"));
            return;
        }
        choice = (await openSelectPrompt({ title: localize(`RMRPG.Summon.TraitNames.${id}`), label: localize("RMRPG.Summon.ChooseOption"), options: choices })) ?? undefined;
        if (!choice)
            return;
    }
    const issues = canPurchaseTrait(config, rank, id, choice);
    if (issues.length) {
        ui.notifications?.warn(localize("RMRPG.Summon.Unavailable"));
        return;
    }
    const traits = [...normalizePurchasedTraits(actor._source?.system?.summon?.traits), { id, ...(choice ? { choice } : {}), rank }];
    await actor.update({ "system.summon.traits": traits });
};
const removeTrait = async (sheet, index) => {
    const actor = sheet.actor;
    const traits = normalizePurchasedTraits(actor._source?.system?.summon?.traits);
    if (index < 0 || index >= traits.length)
        return;
    traits.splice(index, 1);
    await actor.update({ "system.summon.traits": traits });
};
export const bindSummonActions = (sheet, html) => {
    bindDataActions(html, {
        "summon-trait-add": async (event) => {
            event.preventDefault();
            if (!sheet.isEditable)
                return;
            await addTrait(sheet);
        },
        "summon-trait-remove": async (event, trigger) => {
            event.preventDefault();
            if (!sheet.isEditable)
                return;
            await removeTrait(sheet, Number(trigger.dataset.index ?? -1));
        },
        "summon-command": async (event) => {
            event.preventDefault();
            await commandSummon(sheet.actor);
        },
        "summon-reevoke": async (event) => {
            event.preventDefault();
            if (!sheet.isEditable)
                return;
            await reevokeSummon(sheet.actor);
        }
    });
};
