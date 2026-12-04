import { isCharacterActor } from "../../actors/kinds.js";
import { ATTRIBUTE_CONFIG, DERIVED_CONFIG, RESISTANCE_CONFIG } from "./config.js";
import { clampInteger, parseNumericInput } from "../global-functions/utils.js";
import { readDialogNumber, readDialogRawValue } from "./dialog-utils.js";
import { openFormDialog } from "../../ui/dialogs/form-dialog.js";
import { ATTRIBUTE_MAX, ATTRIBUTE_MIN, clampAttribute } from "../../rules/progression.js";
const showActorFormDialog = (title, content) => openFormDialog({
    title,
    content,
    submit: (dialogHtml) => dialogHtml
});
export const openAttributeDialog = async (sheet) => {
    const actor = sheet.actor;
    const isPlayer = actor.type === "player";
    // Aliado: mesmo máximo por atributo dos personagens (livro, pág. 135).
    const clamped = isPlayer || actor.type === "summon";
    const summonCheck = actor.type === "summon" ? actor.system.summon?.computed?.attributes : null;
    const sourceAttributes = actor._source?.system?.attributes ?? {};
    const increaseLabel = game.i18n.localize("RMRPG.Dialogs.Attributes.EvolutionIncrease");
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.Attributes.Title"), `
      <form class="rmrpg-dialog-form">
        ${isPlayer ? `<p class="notes">${game.i18n.localize("RMRPG.Dialogs.Attributes.Hint")}</p>` : ""}
        ${summonCheck
        ? `<p class="notes">${game.i18n.format("RMRPG.Summon.AttributesHint", { expected: summonCheck.expected })}</p>`
        : ""}
        ${ATTRIBUTE_CONFIG.map((attribute) => {
        const label = game.i18n.localize(attribute.labelKey);
        const base = Number(sourceAttributes?.[attribute.key]?.value ?? 0);
        const increase = Number(actor.system.attributes?.[attribute.key]?.increase ?? 0);
        const limits = clamped ? `min="${ATTRIBUTE_MIN}" max="${ATTRIBUTE_MAX}"` : "";
        return `
            <div class="form-group">
              <label>${label}${increase > 0 ? ` <small>(+${increase} ${increaseLabel})</small>` : ""}</label>
              <input type="number" name="${attribute.key}" value="${base}" step="1" ${limits} />
            </div>
          `;
    }).join("")}
      </form>
      `);
    if (!dialog)
        return;
    const updateData = {};
    for (const attribute of ATTRIBUTE_CONFIG) {
        const fallback = Number(sourceAttributes?.[attribute.key]?.value ?? 0);
        const parsed = readDialogNumber(dialog, attribute.key, fallback);
        if (parsed === null)
            return;
        // Atributos de personagem vão de 1 a 10 (livro, Cap. 1).
        updateData[`system.attributes.${attribute.key}.value`] = clamped ? clampAttribute(parsed) : Math.floor(parsed);
    }
    await actor.update(updateData);
};
export const openHpDialog = async (sheet) => {
    const actor = sheet.actor;
    // PJ e Aliado têm HP máximo calculado pelas regras: só o ajuste é editável. PN: máximo livre.
    const isPlayer = actor.type === "player" || actor.type === "summon";
    const hp = actor.system.hp ?? {};
    const maxField = isPlayer
        ? `
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.HP.Max")}</label>
          <span class="form-fields"><strong>${Number(hp.max ?? 1)}</strong></span>
        </div>
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.HP.Bonus")}</label>
          <input type="number" name="hpBonus" value="${Number(hp.bonus ?? 0)}" step="1" />
        </div>
        <p class="notes">${game.i18n.localize("RMRPG.Dialogs.HP.BonusHint")}</p>`
        : `
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.HP.Max")}</label>
          <input type="number" name="hpMax" value="${Number(hp.max ?? 1)}" step="1" />
        </div>`;
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.HP.Title"), `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.HP.Current")}</label>
          <input type="number" name="hpValue" value="${Number(hp.value ?? 0)}" step="1" />
        </div>
        ${maxField}
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.HP.Temp")}</label>
          <input type="number" name="hpTemp" value="${Number(hp.temp ?? 0)}" step="1" />
        </div>
      </form>
      `);
    if (!dialog)
        return;
    const hpValue = readDialogNumber(dialog, "hpValue", Number(hp.value ?? 0));
    const hpTemp = readDialogNumber(dialog, "hpTemp", Number(hp.temp ?? 0));
    if (hpValue === null || hpTemp === null)
        return;
    if (isPlayer) {
        const hpBonus = readDialogNumber(dialog, "hpBonus", Number(hp.bonus ?? 0));
        if (hpBonus === null)
            return;
        const bonus = Math.floor(hpBonus);
        const projectedMax = Math.max(1, Number(hp.max ?? 1) - Number(hp.bonus ?? 0) + bonus);
        await actor.update({
            "system.hp.value": clampInteger(Math.floor(hpValue), 0, projectedMax),
            "system.hp.bonus": bonus,
            "system.hp.temp": Math.max(0, Math.floor(hpTemp))
        });
        return;
    }
    const hpMax = readDialogNumber(dialog, "hpMax", Number(hp.max ?? 1));
    if (hpMax === null)
        return;
    const safeMax = Math.max(1, Math.floor(hpMax));
    await actor.update({
        "system.hp.value": clampInteger(Math.floor(hpValue), 0, safeMax),
        "system.hp.max": safeMax,
        "system.hp.temp": Math.max(0, Math.floor(hpTemp))
    });
};
export const openDefenseDialog = async (sheet) => {
    const current = Number(sheet.actor.system.defense?.value ?? 0);
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.Defense.Title"), `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.Defense.Manual")}</label>
          <input type="number" name="defenseValue" value="${current > 0 ? current : ""}" step="1" placeholder="${game.i18n.localize("RMRPG.Dialogs.Defense.BlankForAuto")}" />
        </div>
      </form>
      `);
    if (!dialog)
        return;
    const input = readDialogRawValue(dialog, "defenseValue");
    if (input === "") {
        await sheet.actor.update({ "system.defense.value": 0 });
        return;
    }
    const parsed = parseNumericInput(input);
    if (parsed === null) {
        ui.notifications.warn(game.i18n.localize("RMRPG.Dialogs.InvalidNumber"));
        return;
    }
    await sheet.actor.update({ "system.defense.value": Math.max(0, Math.floor(parsed)) });
};
export const openDerivedDialog = async (sheet) => {
    const modifiers = sheet.actor.system.derived?.modifiers ?? {};
    const modifierLabel = game.i18n.localize("RMRPG.Dialogs.Derived.Modifier");
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.Derived.Title"), `
      <form class="rmrpg-dialog-form">
        ${DERIVED_CONFIG.map((entry) => {
        const label = game.i18n.localize(entry.labelKey);
        const current = Number(modifiers?.[entry.key] ?? 0);
        return `
            <div class="form-group">
              <label>${label} (${modifierLabel})</label>
              <input type="number" name="mod_${entry.key}" value="${current}" step="1" />
            </div>
          `;
    }).join("")}
      </form>
      `);
    if (!dialog)
        return;
    const updates = {};
    for (const entry of DERIVED_CONFIG) {
        const fallback = Number(modifiers?.[entry.key] ?? 0);
        const parsed = readDialogNumber(dialog, `mod_${entry.key}`, fallback);
        if (parsed === null)
            return;
        updates[`system.derived.modifiers.${entry.key}`] = Math.floor(parsed);
    }
    await sheet.actor.update(updates);
};
export const openResistanceDialog = async (sheet) => {
    // Valor salvo (sem as resistências automáticas do Aliado), para não somar de novo a cada edição.
    const resistance = sheet.actor._source?.system?.resistance ?? sheet.actor.system.resistance ?? {};
    const auto = (sheet.actor.system.resistanceAuto ?? {});
    const hasAuto = Object.values(auto).some((value) => Number(value) > 0);
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.Resistance.Title"), `
      <form class="rmrpg-dialog-form">
        ${RESISTANCE_CONFIG.map((entry) => {
        const label = game.i18n.localize(entry.labelKey);
        const current = Number(resistance?.[entry.key] ?? 0);
        const autoValue = Number(auto?.[entry.key] ?? 0);
        return `
            <div class="form-group">
              <label>${label}</label>
              <input type="number" name="res_${entry.key}" value="${current}" step="1" />
              ${autoValue ? `<span class="hint">+${autoValue} ${game.i18n.localize("RMRPG.Summon.AutoResistance")}</span>` : ""}
            </div>
          `;
    }).join("")}
        ${hasAuto ? `<p class="notes">${game.i18n.localize("RMRPG.Summon.AutoResistanceHint")}</p>` : ""}
      </form>
      `);
    if (!dialog)
        return;
    const updates = {};
    for (const entry of RESISTANCE_CONFIG) {
        const fallback = Number(resistance?.[entry.key] ?? 0);
        const parsed = readDialogNumber(dialog, `res_${entry.key}`, fallback);
        if (parsed === null)
            return;
        updates[`system.resistance.${entry.key}`] = Math.floor(parsed);
    }
    await sheet.actor.update(updates);
};
export const openReikiDialog = async (sheet) => {
    if (!isCharacterActor(sheet.actor))
        return;
    const reiki = sheet.actor.system.player?.reiki ?? {};
    const current = Math.max(0, Math.floor(Number(reiki.current ?? 0)));
    const max = Math.max(0, Math.floor(Number(reiki.max ?? 0)));
    const bonus = Math.floor(Number(reiki.bonus ?? 0));
    const dialog = await showActorFormDialog(game.i18n.localize("RMRPG.Dialogs.Reiki.Title"), `
      <form class="rmrpg-dialog-form">
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.Reiki.Current")}</label>
          <input type="number" name="reikiCurrent" value="${current}" min="0" step="1" />
        </div>
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.Reiki.Max")}</label>
          <span class="form-fields"><strong>${max}</strong></span>
        </div>
        <div class="form-group">
          <label>${game.i18n.localize("RMRPG.Dialogs.Reiki.Bonus")}</label>
          <input type="number" name="reikiBonus" value="${bonus}" step="1" />
        </div>
        <p class="notes">${game.i18n.localize("RMRPG.Dialogs.Reiki.BonusHint")}</p>
      </form>
      `);
    if (!dialog)
        return;
    const parsedCurrent = readDialogNumber(dialog, "reikiCurrent", current);
    const parsedBonus = readDialogNumber(dialog, "reikiBonus", bonus);
    if (parsedCurrent === null || parsedBonus === null)
        return;
    const nextBonus = Math.floor(parsedBonus);
    const projectedMax = Math.max(0, max - bonus + nextBonus);
    await sheet.actor.update({
        "system.player.reiki.current": clampInteger(Math.floor(parsedCurrent), 0, projectedMax),
        "system.player.reiki.bonus": nextBonus
    });
};
