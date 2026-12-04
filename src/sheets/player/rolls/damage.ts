import { localize } from "../../global-functions/utils.js";
import { bindDamageCardControls } from "./damage-apply.js";
import { buildDamageChatContent } from "./damage-chat.js";
import { openDamageRollDialog } from "./damage-dialog.js";
import {
  buildDamageEntriesFromItem,
  buildFallbackDamageEntries,
  evaluateDamageRollResult,
  type DamageRollResult
} from "./damage-eval.js";

export type DamageRollRequest = {
  actor: any;
  item?: any;
  fallbackFormula?: string;
  itemName?: string;
  sourceLabel?: string;
  criticalMultiplier?: number;
};

export const rollDamageWithDialog = async ({
  actor,
  item = null,
  fallbackFormula = "",
  itemName = "",
  sourceLabel = "",
  criticalMultiplier = 1
}: DamageRollRequest): Promise<DamageRollResult | null> => {
  if (!actor) return null;

  const fromItem = buildDamageEntriesFromItem(actor, item);
  const fallbackEntries = fromItem.entries.length ? [] : buildFallbackDamageEntries(fallbackFormula);
  const entries = [...fromItem.entries, ...fallbackEntries];
  const modifiers = [...fromItem.modifiers];

  if (!entries.length && !modifiers.length) {
    ui.notifications.error(localize("RMRPG.Dialogs.Damage.InvalidDamagePart"));
    return null;
  }

  const safeMultiplier = Number.isFinite(Number(criticalMultiplier)) ? Number(criticalMultiplier) : 1;
  const dialogTitle = localize("RMRPG.Dialogs.Damage.Title", {
    label: sourceLabel || itemName || localize("RMRPG.Actor.Actions.Damage")
  });
  const dialogResult = await openDamageRollDialog(dialogTitle, {
    entries,
    modifiers,
    criticalMultiplier: safeMultiplier
  });
  if (!dialogResult) return null;

  const result = await evaluateDamageRollResult({
    actor,
    item,
    itemName,
    sourceLabel,
    dialogResult
  });

  const content = await buildDamageChatContent(result);
  const message = await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content
  });

  const messageId = String((message as any)?.id ?? "");
  if (messageId) {
    bindDamageCardControls(messageId, actor);
  }

  return result;
};
