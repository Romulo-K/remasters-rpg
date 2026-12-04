import { normalizeDamageType } from "../../../abilities/normalizers.js";
import { bindRowTapToggle, foldSection } from "../../../ui/dialogs/mobile-dialog.js";
import { normalizeModifierKind } from "../../../rules/modifiers.js";
import { createModifier } from "./modifiers.js";
import { formatSigned, localize } from "../../global-functions/utils.js";
import { openFormDialog } from "../../../ui/dialogs/form-dialog.js";
import { escapeHtml } from "../item-summary.js";
import { DAMAGE_TYPE_META, getDamageTypeOptions, getModifierTypeOptions, sanitizeFormula, toSafeInteger } from "./damage-eval.js";
const escapeAttr = (value) => escapeHtml(value).replace(/`/g, "&#96;");
const getDamageTypeBadge = (damageType) => {
    const meta = DAMAGE_TYPE_META[damageType];
    const iconMarkup = meta.icon ? `<i class="${meta.icon}" aria-hidden="true"></i>` : "";
    return `
    <span class="rmrpg-damage-type-badge rmrpg-damage-type-${meta.css}">
      ${iconMarkup}
      <span>${escapeHtml(localize(meta.labelKey))}</span>
    </span>
  `;
};
const renderDamageRows = (entries) => entries
    .map((entry, index) => `
      <div class="rmrpg-damage-dialog-row">
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-label">${escapeHtml(entry.label)}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-formula">${escapeHtml(entry.formula)}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-type">${getDamageTypeBadge(entry.damageType)}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-toggle">
          <label class="rmrpg-damage-switch">
            <input type="checkbox" data-role="damage-toggle" data-index="${index}" ${entry.checked ? "checked" : ""} />
            <span></span>
          </label>
        </div>
      </div>
    `)
    .join("");
const renderModifierRows = (modifiers) => modifiers
    .map((modifier, index) => `
      <div class="rmrpg-damage-dialog-row">
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-label">${escapeHtml(modifier.name)}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-formula">${escapeHtml(modifier.type)} ${escapeHtml(formatSigned(toSafeInteger(modifier.value, 0)))}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-type">${getDamageTypeBadge(modifier.damageType)}</div>
        <div class="rmrpg-damage-dialog-cell rmrpg-damage-dialog-toggle">
          <label class="rmrpg-damage-switch">
            <input type="checkbox" data-role="modifier-toggle" data-index="${index}" ${modifier.checked ? "checked" : ""} />
            <span></span>
          </label>
        </div>
      </div>
    `)
    .join("");
const buildPreviewMarkup = (entries, modifiers, criticalMultiplier) => {
    const selectedEntries = entries.filter((entry) => entry.checked);
    const selectedModifiers = modifiers.filter((modifier) => modifier.checked);
    const pieces = [];
    selectedEntries.forEach((entry) => {
        const meta = DAMAGE_TYPE_META[entry.damageType];
        const iconMarkup = meta.icon ? ` <i class="${meta.icon}" aria-hidden="true"></i>` : "";
        pieces.push({
            html: `<span class="rmrpg-damage-preview-term rmrpg-damage-preview-${meta.css}">${escapeHtml(entry.formula)}${iconMarkup}</span>`,
            negative: false
        });
    });
    selectedModifiers.forEach((modifier) => {
        const value = toSafeInteger(modifier.value, 0);
        const meta = DAMAGE_TYPE_META[modifier.damageType];
        const iconMarkup = meta.icon ? ` <i class="${meta.icon}" aria-hidden="true"></i>` : "";
        pieces.push({
            html: `<span class="rmrpg-damage-preview-term rmrpg-damage-preview-${meta.css}">${escapeHtml(`${Math.abs(value)}`)}${iconMarkup}</span>`,
            negative: value < 0
        });
    });
    if (!pieces.length) {
        return `<span class="rmrpg-damage-preview-empty">${escapeHtml(localize("RMRPG.Dialogs.Damage.NoSelection"))}</span>`;
    }
    const multiplierLabel = Number.isFinite(criticalMultiplier) && Math.abs(criticalMultiplier - 1) > 0.0001
        ? `<span class="rmrpg-damage-preview-mult">x${criticalMultiplier}</span>`
        : "";
    let markup = "";
    pieces.forEach((piece, index) => {
        if (index > 0) {
            markup += `<span class="rmrpg-damage-preview-sep">${piece.negative ? "-" : "+"}</span>`;
        }
        else if (piece.negative) {
            markup += '<span class="rmrpg-damage-preview-sep">-</span>';
        }
        markup += piece.html;
    });
    return `${markup}${multiplierLabel}`;
};
export const openDamageRollDialog = async (title, initialData) => {
    const entries = initialData.entries.map((entry) => ({ ...entry }));
    const modifiers = initialData.modifiers.map((modifier) => ({ ...modifier }));
    const typeOptions = getModifierTypeOptions();
    const damageTypeOptions = getDamageTypeOptions();
    const defaultCustomKind = "situational";
    const typeOptionsHtml = typeOptions
        .map((option) => `<option value="${escapeAttr(option.value)}" ${option.value === defaultCustomKind ? "selected" : ""}>${escapeHtml(option.label)}</option>`)
        .join("");
    const damageTypeOptionsHtml = damageTypeOptions
        .map((option) => `<option value="${option.value}">${escapeHtml(option.label)}</option>`)
        .join("");
    const content = `
    <div class="rmrpg-damage-dialog">
      <section class="rmrpg-damage-dialog-section">
        <h3>${escapeHtml(localize("RMRPG.Dialogs.Damage.Dice"))}</h3>
        <div class="rmrpg-damage-dialog-head">
          <span>${escapeHtml(localize("RMRPG.Dialogs.Damage.Label"))}</span>
          <span>${escapeHtml(localize("RMRPG.Dialogs.Damage.Formula"))}</span>
          <span>${escapeHtml(localize("RMRPG.Dialogs.Roll.Type"))}</span>
          <span>${escapeHtml(localize("RMRPG.Dialogs.Roll.Include"))}</span>
        </div>
        <div data-role="damage-rows">${renderDamageRows(entries)}</div>
        ${foldSection(escapeHtml(localize("RMRPG.Mobile.Dialog.AddDice")), `<div class="rmrpg-damage-dialog-add">
          <input type="text" data-role="add-damage-label" placeholder="${escapeAttr(localize("RMRPG.Dialogs.Damage.Label"))}" />
          <input type="text" data-role="add-damage-formula" placeholder="1d6" />
          <select data-role="add-damage-type">${damageTypeOptionsHtml}</select>
          <button type="button" data-role="add-damage">${escapeHtml(localize("RMRPG.Dialogs.Roll.Add"))}</button>
        </div>`)}
      </section>
      <section class="rmrpg-damage-dialog-section">
        <h3>${escapeHtml(localize("RMRPG.Dialogs.Damage.Modifiers"))}</h3>
        <div class="rmrpg-damage-dialog-head">
          <span>${escapeHtml(localize("RMRPG.Dialogs.Roll.Modifier"))}</span>
          <span>${escapeHtml(localize("RMRPG.Dialogs.Damage.TypeValue"))}</span>
          <span>${escapeHtml(localize("RMRPG.Item.Weapon.DamageTypeLabel"))}</span>
          <span>${escapeHtml(localize("RMRPG.Dialogs.Roll.Include"))}</span>
        </div>
        <div data-role="modifier-rows">${renderModifierRows(modifiers)}</div>
        ${foldSection(escapeHtml(localize("RMRPG.Mobile.Dialog.AddModifier")), `<div class="rmrpg-damage-dialog-add rmrpg-damage-dialog-add-mod">
          <input type="text" data-role="add-modifier-name" placeholder="${escapeAttr(localize("RMRPG.Dialogs.Roll.Modifier"))}" />
          <input type="number" data-role="add-modifier-value" placeholder="1" />
          <select data-role="add-modifier-type">${typeOptionsHtml}</select>
          <select data-role="add-modifier-damage-type">${damageTypeOptionsHtml}</select>
          <button type="button" data-role="add-modifier">${escapeHtml(localize("RMRPG.Dialogs.Roll.Add"))}</button>
        </div>`)}
      </section>
      <section class="rmrpg-damage-dialog-section rmrpg-damage-dialog-extras">
        <label class="rmrpg-damage-extra">
          <span>${escapeHtml(localize("RMRPG.Attack.PiercingLabel"))}</span>
          <input type="number" min="0" step="1" data-role="piercing" value="${Math.max(0, toSafeInteger(initialData.piercing, 0))}" />
        </label>
        ${initialData.automatic
        ? `<label class="rmrpg-damage-extra">
          <span>${escapeHtml(localize("RMRPG.Attack.AutomaticUses", { max: initialData.automatic.maxUses }))}</span>
          <input type="number" min="0" max="${initialData.automatic.maxUses}" step="1" data-role="automatic-uses" value="0" ${initialData.automatic.maxUses < 1 ? "disabled" : ""} />
        </label>`
        : ""}
      </section>
      <div class="rmrpg-damage-dialog-preview" data-role="damage-preview"></div>
    </div>
  `;
    const sync = (html) => {
        html.find("[data-role='damage-rows']").html(renderDamageRows(entries));
        html.find("[data-role='modifier-rows']").html(renderModifierRows(modifiers));
        html.find("[data-role='damage-preview']").html(buildPreviewMarkup(entries, modifiers, initialData.criticalMultiplier));
        html.find("[data-role='damage-toggle']").on("change", (event) => {
            const index = Number(event.currentTarget.dataset.index ?? -1);
            if (!Number.isFinite(index) || index < 0 || index >= entries.length)
                return;
            entries[index].checked = Boolean(event.currentTarget.checked);
            html.find("[data-role='damage-preview']").html(buildPreviewMarkup(entries, modifiers, initialData.criticalMultiplier));
        });
        html.find("[data-role='modifier-toggle']").on("change", (event) => {
            const index = Number(event.currentTarget.dataset.index ?? -1);
            if (!Number.isFinite(index) || index < 0 || index >= modifiers.length)
                return;
            modifiers[index].checked = Boolean(event.currentTarget.checked);
            html.find("[data-role='damage-preview']").html(buildPreviewMarkup(entries, modifiers, initialData.criticalMultiplier));
        });
    };
    return openFormDialog({
        title,
        content,
        submitButton: {
            key: "roll",
            label: localize("RMRPG.Dialogs.Damage.Roll"),
            icon: "<i class='fas fa-dice-d20'></i>"
        },
        defaultButton: "roll",
        submit: (html) => {
            const maxUses = initialData.automatic?.maxUses ?? 0;
            const rawUses = toSafeInteger(html.find("[data-role='automatic-uses']").val(), 0);
            return {
                entries: entries.map((entry) => ({ ...entry })),
                modifiers: modifiers.map((modifier) => ({ ...modifier })),
                criticalMultiplier: initialData.criticalMultiplier,
                piercing: Math.max(0, toSafeInteger(html.find("[data-role='piercing']").val(), 0)),
                automaticUses: Math.min(maxUses, Math.max(0, rawUses)),
                automaticDamageType: initialData.automatic?.damageType ?? "physical"
            };
        },
        render: (html) => {
            bindRowTapToggle(html.get(0), ".rmrpg-damage-dialog-row");
            const addDamageLabel = html.find("[data-role='add-damage-label']");
            const addDamageFormula = html.find("[data-role='add-damage-formula']");
            const addDamageType = html.find("[data-role='add-damage-type']");
            const addModifierName = html.find("[data-role='add-modifier-name']");
            const addModifierValue = html.find("[data-role='add-modifier-value']");
            const addModifierType = html.find("[data-role='add-modifier-type']");
            const addModifierDamageType = html.find("[data-role='add-modifier-damage-type']");
            sync(html);
            html.find("[data-role='add-damage']").on("click", () => {
                const label = sanitizeFormula(addDamageLabel.val());
                const formula = sanitizeFormula(addDamageFormula.val());
                const damageType = normalizeDamageType(addDamageType.val());
                if (!label || !formula) {
                    ui.notifications.error(localize("RMRPG.Dialogs.Damage.InvalidDamagePart"));
                    return;
                }
                entries.push({
                    key: `custom-damage-${entries.length + 1}`,
                    label,
                    formula,
                    damageType,
                    checked: true
                });
                addDamageLabel.val("");
                addDamageFormula.val("");
                addDamageType.val("none");
                sync(html);
            });
            html.find("[data-role='add-modifier']").on("click", () => {
                const name = sanitizeFormula(addModifierName.val());
                const rawValue = Number(addModifierValue.val());
                const kind = normalizeModifierKind(sanitizeFormula(addModifierType.val()) || defaultCustomKind);
                const damageType = normalizeDamageType(addModifierDamageType.val());
                if (!name || !Number.isFinite(rawValue)) {
                    ui.notifications.error(localize("RMRPG.Dialogs.Roll.InvalidModifier"));
                    return;
                }
                modifiers.push({
                    ...createModifier({
                        key: `custom-modifier-${modifiers.length + 1}`,
                        name,
                        kind,
                        value: rawValue
                    }),
                    damageType
                });
                addModifierName.val("");
                addModifierValue.val("");
                addModifierType.val(defaultCustomKind);
                addModifierDamageType.val("none");
                sync(html);
            });
        }
    });
};
