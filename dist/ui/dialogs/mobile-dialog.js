import { isMobileMode } from "../mobile.js";
/**
 * Diálogos no celular (Etapa 14).
 * - foldSection: parte secundária (ex.: "adicionar modificador") recolhida no celular; no computador fica
 *   aberta e o título some, então a aparência é a de sempre.
 * - bindRowTapToggle: no celular, tocar em qualquer lugar da linha liga/desliga o interruptor dela.
 */
export const foldSection = (summary, inner, mobile = isMobileMode()) => `<details class="rmrpg-fold"${mobile ? "" : " open"}><summary class="rmrpg-fold-summary"><i class="fas fa-plus" aria-hidden="true"></i> ${summary}</summary>${inner}</details>`;
export const bindRowTapToggle = (root, rowSelector, mobile = isMobileMode) => {
    if (!root)
        return;
    root.addEventListener("click", (event) => {
        if (!mobile())
            return;
        const target = event.target;
        if (!target || target.closest("input, label, button, select, textarea, a, summary"))
            return;
        const row = target.closest(rowSelector);
        if (!row || !root.contains(row))
            return;
        const box = row.querySelector("input[type='checkbox']");
        if (!box || box.disabled)
            return;
        box.checked = !box.checked;
        box.dispatchEvent(new Event("change", { bubbles: true }));
    });
};
