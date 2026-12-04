import { formatSigned, localize } from "../../global-functions/utils.js";
import { escapeHtml } from "../item-summary.js";
import { DAMAGE_TYPE_META, getDamageTypeLabel, toSafeInteger, type DamageModifierEntry, type DamageRollResult, type DamageTermRoll } from "./damage-eval.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";

const formatBreakdown = (values: number[]) => {
  if (!values.length) return "(0)";
  let label = "";
  values.forEach((value, index) => {
    if (index === 0) {
      label = `${value}`;
      return;
    }
    label += value >= 0 ? ` + ${value}` : ` - ${Math.abs(value)}`;
  });
  return `(${label})`;
};

const buildFormulaMarkup = (terms: DamageTermRoll[], modifiers: DamageModifierEntry[], criticalMultiplier: number) => {
  const formulaChunks: Array<{ html: string; negative: boolean }> = [];

  terms.forEach((term) => {
    const meta = DAMAGE_TYPE_META[term.entry.damageType];
    const iconMarkup = meta.icon ? `<i class="${meta.icon}" aria-hidden="true"></i>` : "";
    formulaChunks.push({
      html: `
        <span class="rmrpg-damage-formula-term rmrpg-damage-preview-${meta.css}">
          ${escapeHtml(term.entry.formula)}
          ${iconMarkup}
        </span>
      `,
      negative: false
    });
  });

  modifiers
    .filter((modifier) => modifier.checked)
    .forEach((modifier) => {
      const value = toSafeInteger(modifier.value, 0);
      const meta = DAMAGE_TYPE_META[modifier.damageType];
      const iconMarkup = meta.icon ? `<i class="${meta.icon}" aria-hidden="true"></i>` : "";
      formulaChunks.push({
        html: `
          <span class="rmrpg-damage-formula-term rmrpg-damage-preview-${meta.css}">
            ${escapeHtml(`${Math.abs(value)}`)}
            ${iconMarkup}
          </span>
        `,
        negative: value < 0
      });
    });

  if (!formulaChunks.length) {
    return `<span class="rmrpg-damage-preview-empty">${escapeHtml(localize("RMRPG.Dialogs.Damage.NoSelection"))}</span>`;
  }

  const criticalBadge =
    Number.isFinite(criticalMultiplier) && Math.abs(criticalMultiplier - 1) > 0.0001
      ? `<span class="rmrpg-damage-critical-badge">x${criticalMultiplier}</span>`
      : "";
  let markup = "";
  formulaChunks.forEach((chunk, index) => {
    if (index > 0) {
      markup += `<span class="rmrpg-damage-formula-plus">${chunk.negative ? "-" : "+"}</span>`;
    } else if (chunk.negative) {
      markup += '<span class="rmrpg-damage-formula-plus">-</span>';
    }
    markup += chunk.html;
  });
  return `${markup}${criticalBadge}`;
};

const buildDetailsMarkup = (result: DamageRollResult) => {
  const detailTags: string[] = [];
  result.terms.forEach((term) => {
    detailTags.push(
      `<span class="rmrpg-damage-detail">${escapeHtml(term.entry.label)} ${escapeHtml(
        formatSigned(term.total)
      )} ${escapeHtml(getDamageTypeLabel(term.entry.damageType))}</span>`
    );
  });

  result.modifiers
    .filter((modifier) => modifier.checked)
    .forEach((modifier) => {
      detailTags.push(
        `<span class="rmrpg-damage-detail">${escapeHtml(modifier.name)} ${escapeHtml(
          formatSigned(toSafeInteger(modifier.value, 0))
        )}</span>`
      );
    });

  if (!detailTags.length) {
    return `<span class="rmrpg-damage-detail rmrpg-damage-detail-empty">${escapeHtml(localize("RMRPG.Dialogs.Damage.NoSelection"))}</span>`;
  }

  return detailTags.join("");
};

export const buildDamageChatContent = async (result: DamageRollResult, options: { hasAreaSave?: boolean } = {}) => {
  const title = localize("RMRPG.Dialogs.Damage.ChatTitle", { label: result.sourceLabel });
  const detailsMarkup = buildDetailsMarkup(result);
  const formulaMarkup = buildFormulaMarkup(result.terms, result.modifiers, result.criticalMultiplier);
  const breakdown = formatBreakdown(result.breakdownValues);

  return renderChatCard("damage", {
    ...getChatMeta(result.actor),
    title,
    total: result.total,
    tags: result.tags,
    hasTags: result.tags.length > 0,
    defaultTag: localize("RMRPG.Actor.Actions.Damage"),
    formulaMarkup,
    detailsMarkup,
    breakdown,
    damageLabel: localize("RMRPG.Actor.Actions.Damage"),
    halfLabel: localize("RMRPG.Actor.Damage.Half"),
    doubleLabel: localize("RMRPG.Actor.Damage.Double"),
    soakLabel: localize("RMRPG.Actor.Damage.Soak"),
    parts: result.parts.map((part) => ({
      amount: part.amount,
      label: getDamageTypeLabel(part.type as any),
      css: DAMAGE_TYPE_META[part.type as keyof typeof DAMAGE_TYPE_META]?.css ?? "none"
    })),
    hasParts: result.parts.length > 1 || (result.parts.length === 1 && result.parts[0].type !== "none"),
    piercing: result.piercing,
    piercingLabel: localize("RMRPG.Attack.PiercingBadge", { value: result.piercing }),
    isCritical: result.criticalMultiplier >= 2,
    criticalLabel: localize("RMRPG.Attack.CriticalBadge"),
    hasAreaSave: Boolean(options.hasAreaSave),
    areaSaveLabel: localize("RMRPG.Attack.ApplyBySaves"),
    automaticLabel: result.automaticUses > 0 ? localize("RMRPG.Attack.AutomaticBadge", { uses: result.automaticUses }) : ""
  });
};
