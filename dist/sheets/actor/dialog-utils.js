import { localize, parseNumericInput } from "../global-functions/utils.js";
import { openFormDialog } from "../../ui/dialogs/form-dialog.js";
export const showDialog = async (title, content) => openFormDialog({
    title,
    content,
    submit: (dialogHtml) => dialogHtml
});
export const readDialogRawValue = (dialogHtml, inputName) => String(dialogHtml.find(`[name='${inputName}']`).val() ?? "").trim();
export const readDialogNumber = (dialogHtml, inputName, fallback) => {
    const raw = readDialogRawValue(dialogHtml, inputName);
    if (raw === "") {
        return fallback;
    }
    const parsed = parseNumericInput(raw);
    if (parsed === null) {
        ui.notifications.warn(localize("RMRPG.Dialogs.InvalidNumber"));
        return null;
    }
    return parsed;
};
