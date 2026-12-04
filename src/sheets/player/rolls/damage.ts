import { ChatMessage } from "../../../foundry/compat.js";
import { localize } from "../../global-functions/utils.js";
import { SYSTEM_ID } from "../../../constants.js";
import { buildDamageChatContent } from "./damage-chat.js";
import { openDamageRollDialog } from "./damage-dialog.js";
import {
  buildDamageEntriesFromItem,
  buildFallbackDamageEntries,
  evaluateDamageRollResult,
  type DamageRollResult
} from "./damage-eval.js";
import { CRITICAL_DAMAGE_MULTIPLIER } from "../../../rules/damage.js";
import { AUTOMATIC_AMMO_COST } from "../../../rules/attacks.js";
import { normalizeWeaponData } from "../../../rules/weapon-data.js";

export const DAMAGE_FLAG = "damage";

export type DamageCardFlag = {
  actorUuid: string;
  sourceLabel: string;
  parts: Array<{ type: string; amount: number }>;
  total: number;
  piercing: number;
  critical: boolean;
  areaSave?: { messageId: string; destructive: boolean } | null;
};

export type DamageRollRequest = {
  actor: any;
  item?: any;
  fallbackFormula?: string;
  itemName?: string;
  sourceLabel?: string;
  /** Multiplicador manual (legado). Prefira `critical`. */
  criticalMultiplier?: number;
  /** Sucesso Crítico no ataque: dano final ×2 e Mortífero eleva o dado. */
  critical?: boolean;
  /** Ataque desarmado. */
  unarmed?: boolean;
  /** Habilidade em área: liga o cartão de dano aos testes salvos no cartão de conjuração. */
  areaSave?: { messageId: string; destructive: boolean } | null;
};

const STATUS_FLAT_FOOTED = ["desprevenido", "flatFooted", "flat-footed", "off-guard"];

const anyTargetFlatFooted = () =>
  Array.from(game.user?.targets ?? []).some((token: any) => {
    const statuses: Set<string> | undefined = token?.actor?.statuses;
    return Boolean(statuses && STATUS_FLAT_FOOTED.some((id) => statuses.has(id)));
  });

export const rollDamageWithDialog = async ({
  actor,
  item = null,
  fallbackFormula = "",
  itemName = "",
  sourceLabel = "",
  criticalMultiplier = 1,
  critical = false,
  unarmed = false,
  areaSave = null
}: DamageRollRequest): Promise<DamageRollResult | null> => {
  if (!actor) return null;

  const fromItem = buildDamageEntriesFromItem(actor, item, { critical, unarmed, targetFlatFooted: anyTargetFlatFooted() });
  const fallbackEntries = fromItem.entries.length ? [] : buildFallbackDamageEntries(fallbackFormula);
  const entries = [...fromItem.entries, ...fallbackEntries];
  const modifiers = [...fromItem.modifiers];

  if (!entries.length && !modifiers.length) {
    ui.notifications.error(localize("RMRPG.Dialogs.Damage.InvalidDamagePart"));
    return null;
  }

  const manualMultiplier = Number.isFinite(Number(criticalMultiplier)) ? Number(criticalMultiplier) : 1;
  const safeMultiplier = critical ? CRITICAL_DAMAGE_MULTIPLIER : manualMultiplier;
  const dialogTitle = localize("RMRPG.Dialogs.Damage.Title", {
    label: sourceLabel || itemName || localize("RMRPG.Actor.Actions.Damage")
  });
  const dialogResult = await openDamageRollDialog(dialogTitle, {
    entries,
    modifiers,
    criticalMultiplier: safeMultiplier,
    piercing: fromItem.piercing,
    automatic: fromItem.automatic
  });
  if (!dialogResult) return null;

  const result = await evaluateDamageRollResult({
    actor,
    item,
    itemName,
    sourceLabel,
    dialogResult
  });

  // Automática: cada uso gasta 10 munições.
  if (item?.type === "weapon" && result.automaticUses > 0) {
    const weapon = normalizeWeaponData(item.system?.weapon);
    const next = Math.max(0, weapon.ammo.value - result.automaticUses * AUTOMATIC_AMMO_COST);
    await item.update({ "system.weapon.ammo.value": next });
  }

  const content = await buildDamageChatContent(result, { hasAreaSave: Boolean(areaSave?.messageId) });
  const flag: DamageCardFlag = {
    actorUuid: String(actor?.uuid ?? ""),
    sourceLabel: result.sourceLabel,
    parts: result.parts.map((part) => ({ type: part.type, amount: part.amount })),
    total: result.total,
    piercing: result.piercing,
    critical: safeMultiplier >= CRITICAL_DAMAGE_MULTIPLIER,
    areaSave: areaSave && areaSave.messageId ? areaSave : null
  };
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content,
    flags: { [SYSTEM_ID]: { [DAMAGE_FLAG]: flag } }
  });

  return result;
};
