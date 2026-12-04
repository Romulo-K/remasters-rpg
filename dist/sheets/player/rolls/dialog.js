import { formatSigned, localize } from "../../global-functions/utils.js";
import { openFormDialog } from "../../../ui/dialogs/form-dialog.js";
import { escapeHtml } from "../item-summary.js";
import { normalizeModifierKind } from "../../../rules/modifiers.js";
import { appliedModifierFlags, getCustomModifierKindOptions, getModifierKindLabel, totalModifiers } from "./modifiers.js";
export const openRollDialog = async (title, modifiers, allowCustom = true) => {
    const rollLabel = localize("RMRPG.Common.Roll");
    const typeOptions = getCustomModifierKindOptions();
    const defaultCustomKind = "situational";
    const ignoredLabel = localize("RMRPG.Dialogs.Roll.IgnoredSameType");
    const state = modifiers.map((modifier) => {
        const kind = normalizeModifierKind(modifier.kind);
        return {
            ...modifier,
            kind,
            type: modifier.type || getModifierKindLabel(kind),
            value: Math.floor(Number(modifier.value) || 0),
            checked: Boolean(modifier.checked)
        };
    });
    const renderRows = () => {
        const applied = appliedModifierFlags(state);
        return state
            .map((modifier, index) => {
            const valueLabel = formatSigned(modifier.value);
            const ignored = modifier.checked && modifier.value !== 0 && !applied[index];
            return `
            <tr class="${ignored ? "is-ignored" : ""}">
              <td>${escapeHtml(modifier.name)}${ignored ? ` <em class="rmrpg-roll-ignored">(${escapeHtml(ignoredLabel)})</em>` : ""}</td>
              <td>${escapeHtml(modifier.type)}</td>
              <td>${valueLabel}</td>
              <td><input type="checkbox" class="modifier-toggle" data-index="${index}" ${modifier.checked ? "checked" : ""} /></td>
            </tr>
          `;
        })
            .join("");
    };
    const typeOptionsHtml = typeOptions
        .map((option) => `<option value="${option.value}" ${option.value === defaultCustomKind ? "selected" : ""}>${escapeHtml(option.label)}</option>`)
        .join("");
    const content = `
      <div class="rmrpg-roll-dialog">
        <table class="rmrpg-roll-table">
          <thead>
            <tr>
              <th>${localize("RMRPG.Dialogs.Roll.Modifier")}</th>
              <th>${localize("RMRPG.Dialogs.Roll.Type")}</th>
              <th>${localize("RMRPG.Dialogs.Roll.Value")}</th>
              <th>${localize("RMRPG.Dialogs.Roll.Include")}</th>
            </tr>
          </thead>
          <tbody id="modifier-table">
            ${renderRows()}
          </tbody>
        </table>
        ${allowCustom
        ? `
          <div class="rmrpg-roll-custom">
            <input type="text" data-role="modifier-name" placeholder="${localize("RMRPG.Dialogs.Roll.ModifierPlaceholder")}" />
            <input type="number" data-role="modifier-value" placeholder="1" />
            <select data-role="modifier-type">
              ${typeOptionsHtml}
            </select>
            <button type="button" data-role="modifier-add">${localize("RMRPG.Dialogs.Roll.Add")}</button>
          </div>
        `
        : ""}
      </div>
    `;
    let appRoot = null;
    const updateRollLabel = (_html) => {
        const total = totalModifiers(state);
        const label = `${rollLabel} (${formatSigned(total)})`;
        const button = appRoot?.find("button[data-action='roll']");
        if (!button?.length)
            return;
        const textNode = button.find("span");
        if (textNode.length)
            textNode.text(label);
        else
            button.html(`<i class="fas fa-dice-d20"></i> ${label}`);
    };
    const bindToggleEvents = (html) => {
        html.find(".modifier-toggle").on("change", (event) => {
            const index = Number(event.currentTarget.dataset.index);
            if (!Number.isFinite(index) || index < 0 || index >= state.length)
                return;
            state[index].checked = Boolean(event.currentTarget.checked);
            syncTable(html);
        });
    };
    const syncTable = (html) => {
        html.find("#modifier-table").html(renderRows());
        bindToggleEvents(html);
        updateRollLabel(html);
    };
    return openFormDialog({
        title,
        content,
        submitButton: {
            key: "roll",
            label: rollLabel,
            icon: "<i class='fas fa-dice-d20'></i>"
        },
        defaultButton: "roll",
        submit: () => ({
            total: totalModifiers(state),
            modifiers: state.map((modifier) => ({ ...modifier }))
        }),
        render: (html, root) => {
            appRoot = root;
            syncTable(html);
            if (!allowCustom)
                return;
            const nameInput = html.find("[data-role='modifier-name']");
            const valueInput = html.find("[data-role='modifier-value']");
            const typeSelect = html.find("[data-role='modifier-type']");
            const addModifier = () => {
                const kind = normalizeModifierKind(String(typeSelect.val() ?? defaultCustomKind));
                const rawValue = String(valueInput.val() ?? "").trim().replace(",", ".");
                const value = Number(rawValue);
                // Sem nome: usa o tipo escolhido (ex.: "Circunstancial") como nome.
                const name = String(nameInput.val() ?? "").trim() || getModifierKindLabel(kind);
                if (!rawValue || !Number.isFinite(value) || Math.trunc(value) === 0) {
                    ui.notifications.warn(localize("RMRPG.Dialogs.Roll.InvalidModifierValue"));
                    valueInput.get(0)?.focus();
                    return;
                }
                state.push({
                    name,
                    kind,
                    type: getModifierKindLabel(kind),
                    value: Math.trunc(value),
                    checked: true
                });
                nameInput.val("");
                valueInput.val("");
                typeSelect.val(defaultCustomKind);
                syncTable(html);
            };
            html.find("[data-role='modifier-add']").on("click", (event) => {
                event.preventDefault();
                addModifier();
            });
            // Enter nos campos do modificador adiciona o modificador em vez de rolar.
            html.find("[data-role='modifier-name'], [data-role='modifier-value']").on("keydown", (event) => {
                if (event.key !== "Enter")
                    return;
                event.preventDefault();
                event.stopPropagation();
                addModifier();
            });
        }
    });
};
