import { isCharacterActor } from "../../../actors/kinds.js";
import { ATTRIBUTE_CONFIG } from "../../actor/config.js";
import { localize } from "../../global-functions/utils.js";
import { readDialogRawValue } from "../../actor/dialog-utils.js";
import { openFormDialog } from "../../../ui/dialogs/form-dialog.js";
export const openCastingAttributeDialog = async (sheet) => {
    if (!isCharacterActor(sheet.actor))
        return;
    const current = String(sheet.actor.system.player?.casting?.attribute ?? "mente");
    const dialog = await openFormDialog({
        title: localize("RMRPG.Actor.Abilities.CastingAttributeTitle"),
        content: `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${localize("RMRPG.Actor.Abilities.CastingAttribute")}</label>
          <select name="castingAttribute">
            ${ATTRIBUTE_CONFIG.map((entry) => {
            const selected = entry.key === current ? "selected" : "";
            return `<option value="${entry.key}" ${selected}>${localize(entry.labelKey)}</option>`;
        }).join("")}
          </select>
        </div>
      </form>
    `,
        submit: (dialogHtml) => dialogHtml
    });
    if (!dialog)
        return;
    const nextAttribute = readDialogRawValue(dialog, "castingAttribute") || "mente";
    await sheet.actor.update({ "system.player.casting.attribute": nextAttribute });
};
