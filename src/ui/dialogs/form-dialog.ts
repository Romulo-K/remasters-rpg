import { DialogV2 } from "../../foundry/compat.js";
import { SYSTEM_ID } from "../../constants.js";
import { firstElement, wrapDom } from "../dom.js";
type FormDialogButtonConfig = {
  key?: string;
  label?: string;
  icon?: string;
};

export type FormDialogSelectOption = {
  value: string;
  label: string;
};

export type OpenFormDialogConfig<T> = {
  title: string;
  content: string;
  /** Recebe o conteúdo do diálogo (DomQuery). */
  submit?: (dialogHtml: JQuery) => T | Promise<T>;
  /** Recebe o conteúdo do diálogo e a janela inteira (para mexer nos botões). */
  render?: (dialogHtml: JQuery, appRoot: JQuery) => void;
  submitButton?: FormDialogButtonConfig;
  cancelButton?: FormDialogButtonConfig;
  defaultButton?: string;
  /** Largura da janela em pixels. */
  width?: number;
};

const isPunkCity = () => {
  try {
    return Boolean(game.settings.get(SYSTEM_ID, "punkCityTheme"));
  } catch {
    return false;
  }
};

/** O DialogV2 já embrulha o conteúdo num <form>: formulários internos viram <div>. */
const unwrapForms = (content: string) =>
  content.replace(/<form\b([^>]*)>/gi, "<div$1>").replace(/<\/form>/gi, "</div>");

const iconClass = (icon: string | undefined, fallback: string) => {
  const match = String(icon ?? "").match(/class=['"]([^'"]+)['"]/);
  return match ? match[1] : icon && !icon.includes("<") ? icon : fallback;
};

/**
 * Diálogo de formulário sobre o DialogV2 (Foundry v13/v14).
 * Resolve com o retorno de `submit` ou `null` se o diálogo for fechado/cancelado.
 */
export const openFormDialog = async <T>(config: OpenFormDialogConfig<T>): Promise<T | null> => {
  const submitKey = String(config.submitButton?.key ?? "save");
  const cancelKey = String(config.cancelButton?.key ?? "cancel");
  const submitLabel = config.submitButton?.label ?? game.i18n.localize("RMRPG.Common.Save");
  const cancelLabel = config.cancelButton?.label ?? game.i18n.localize("RMRPG.Common.Cancel");
  const wrapperClass = "rmrpg-dialog-content";
  // Tema claro dentro do diálogo (o v13 usa o escuro por padrão); no Punk City fica o escuro do sistema.
  const themeClass = isPunkCity() ? "" : " themed theme-light";
  const content = `<div class="${wrapperClass}${themeClass}">${unwrapForms(config.content)}</div>`;

  const contentOf = (root: HTMLElement | null) => {
    const wrapper = root?.querySelector<HTMLElement>(`.${wrapperClass}`) ?? root;
    return wrapDom(wrapper);
  };
  const rootOf = (arg: any): HTMLElement | null => firstElement(arg?.element ?? arg);

  try {
    // Atenção: o DialogV2 não aceita chaves com valor undefined (ex.: position), só as omitidas.
    const options: Record<string, unknown> = {
      window: { title: config.title },
      classes: ["rmrpg", "rmrpg-dialog"],
      content,
      rejectClose: false,
      buttons: [
        {
          action: cancelKey,
          label: cancelLabel,
          icon: iconClass(config.cancelButton?.icon, "fas fa-times"),
          callback: () => null
        },
        {
          action: submitKey,
          label: submitLabel,
          icon: iconClass(config.submitButton?.icon, "fas fa-check"),
          default: (config.defaultButton ?? submitKey) === submitKey,
          callback: async (_event: Event, button: HTMLButtonElement, dialog: any) => {
            const root = rootOf(dialog) ?? (button?.form as HTMLElement | null) ?? null;
            const html = contentOf(root);
            if (config.submit) return { value: await config.submit(html) };
            return { value: html as unknown as T };
          }
        }
      ],
      render: (_event: Event, dialog: any) => {
        const root = rootOf(dialog);
        config.render?.(contentOf(root), wrapDom(root));
      }
    };
    if (config.width) options.position = { width: config.width };
    const result = await DialogV2.wait(options);
    if (result && typeof result === "object" && "value" in result) return (result as { value: T }).value;
    return null;
  } catch (error) {
    console.error("remasters-rpg | Falha no diálogo", error);
    return null;
  }
};

/** Confirmação sim/não (DialogV2.confirm). */
export const confirmDialog = async (title: string, content: string): Promise<boolean> => {
  try {
    const themeClass = isPunkCity() ? "" : " themed theme-light";
    const result = await DialogV2.confirm({
      window: { title },
      content: `<div class="rmrpg-dialog-content${themeClass}">${unwrapForms(content)}</div>`,
      classes: ["rmrpg", "rmrpg-dialog"],
      rejectClose: false
    });
    return result === true;
  } catch (_error) {
    return false;
  }
};

export const openSelectPrompt = async (config: {
  title: string;
  label: string;
  inputName?: string;
  options: FormDialogSelectOption[];
  selectedValue?: string;
}): Promise<string | null> => {
  const inputName = String(config.inputName ?? "value").trim() || "value";
  const optionsHtml = config.options
    .map((option) => {
      const value = String(option.value ?? "");
      const label = String(option.label ?? value);
      const selected = value === String(config.selectedValue ?? "") ? " selected" : "";
      return `<option value="${value}"${selected}>${label}</option>`;
    })
    .join("");

  return openFormDialog<string>({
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
