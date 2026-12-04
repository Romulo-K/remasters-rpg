import { DialogV1 } from "../../foundry/compat.js";
export const openFormDialog = async (config) => new Promise((resolve) => {
    let resolved = false;
    const submitKey = String(config.submitButton?.key ?? "save");
    const cancelKey = String(config.cancelButton?.key ?? "cancel");
    const submitLabel = config.submitButton?.label ?? game.i18n.localize("RMRPG.Common.Save");
    const cancelLabel = config.cancelButton?.label ?? game.i18n.localize("RMRPG.Common.Cancel");
    const submitIcon = config.submitButton?.icon ?? "<i class='fas fa-check'></i>";
    const cancelIcon = config.cancelButton?.icon ?? "<i class='fas fa-times'></i>";
    new DialogV1({
        title: config.title,
        content: config.content,
        buttons: {
            [cancelKey]: {
                icon: cancelIcon,
                label: cancelLabel,
                callback: () => {
                    resolved = true;
                    resolve(null);
                }
            },
            [submitKey]: {
                icon: submitIcon,
                label: submitLabel,
                callback: async (dialogHtml) => {
                    resolved = true;
                    if (config.submit) {
                        resolve(await config.submit(dialogHtml));
                        return;
                    }
                    resolve(dialogHtml);
                }
            }
        },
        default: config.defaultButton ?? submitKey,
        render: (dialogHtml) => {
            config.render?.(dialogHtml);
        },
        close: () => {
            if (!resolved)
                resolve(null);
        }
    }).render(true);
});
export const openSelectPrompt = async (config) => {
    const inputName = String(config.inputName ?? "value").trim() || "value";
    const optionsHtml = config.options
        .map((option) => {
        const value = String(option.value ?? "");
        const label = String(option.label ?? value);
        const selected = value === String(config.selectedValue ?? "") ? " selected" : "";
        return `<option value="${value}"${selected}>${label}</option>`;
    })
        .join("");
    return openFormDialog({
        title: config.title,
        content: `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${config.label}</label>
          <select name="${inputName}">${optionsHtml}</select>
        </div>
      </form>
    `,
        submit: (dialogHtml) => String(dialogHtml.find(`[name='${inputName}']`).val() ?? "").trim()
    });
};
