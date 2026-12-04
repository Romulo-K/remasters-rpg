import { Roll, ChatMessage } from "../../../foundry/compat.js";
import { localize } from "../../global-functions/utils.js";
import { SYSTEM_ID } from "../../../constants.js";
import { formatSigned } from "../../../utils/text.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";
import { resolveCheckOutcome, type CheckOutcome } from "../../../rules/checks.js";

export const CHECK_FLAG = "check";

export type { CheckOutcome } from "../../../rules/checks.js";

export type RollCheckOptions = {
  actor: any;
  label: string;
  totalModifier: number;
  dc?: number | null;
  targetInfoLabel?: string;
  passosDeSucessos?: number;
  passosDeFalha?: number;
  breakdownTags?: string[];
  damageButton?: {
    formula: string;
    itemName?: string;
    itemId?: string;
  } | null;
  /** Metadados do ataque (categoria e item) usados pelo botão de dano. */
  attack?: {
    category: string;
    itemId?: string;
  } | null;
  /** Alvo Incapacitado: um acerto vira sucesso crítico. */
  upgradeSuccessToCritical?: boolean;
  /** Valor mínimo do d20 (Segunda Chance: 9 ou menos conta como 10). */
  minDie?: number | null;
  /** Indica que esta rolagem já é a Segunda Chance (não oferece outra). */
  isSecondChance?: boolean;
};

export type CheckResult = {
  roll: any;
  total: number;
  dc: number | null;
  naturalD20: number | null;
  outcome: CheckOutcome | null;
};

const OUTCOME_LABEL_KEY: Record<CheckOutcome, string> = {
  "critical-success": "RMRPG.Dialogs.Roll.Outcomes.CriticalSuccess",
  success: "RMRPG.Dialogs.Roll.Outcomes.Success",
  failure: "RMRPG.Dialogs.Roll.Outcomes.Failure",
  "critical-failure": "RMRPG.Dialogs.Roll.Outcomes.CriticalFailure"
};

const toStepValue = (value: unknown) => {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor(parsed));
};

const normalizeOptionalDc = (value: unknown) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.floor(parsed) : null;
};

const extractNaturalD20 = (roll: any) => {
  const d20 = Array.isArray(roll?.dice) ? roll.dice.find((die: any) => Number(die?.faces) === 20) : null;
  if (!d20) return null;
  const activeResult = Array.isArray(d20.results) ? d20.results.find((entry: any) => entry?.active !== false) : null;
  const value = Number(activeResult?.result ?? d20.total);
  return Number.isFinite(value) ? Math.floor(value) : null;
};

const buildFormulaLabel = (totalModifier: number) => {
  if (totalModifier === 0) return "1d20";
  return `1d20 ${totalModifier > 0 ? "+" : "-"} ${Math.abs(totalModifier)}`;
};

const getDiceRows = (roll: any) => {
  const rows: Array<{ formula: string; values: number[]; total: number }> = [];
  const dice = Array.isArray(roll?.dice) ? roll.dice : [];
  for (const die of dice) {
    const faces = Number(die?.faces ?? 0);
    if (!Number.isFinite(faces) || faces <= 0) continue;
    const values = Array.isArray(die?.results)
      ? die.results
          .filter((entry: any) => entry?.active !== false)
          .map((entry: any) => Number(entry?.result))
          .filter((value: number) => Number.isFinite(value))
          .map((value: number) => Math.floor(value))
      : [];
    rows.push({
      formula: `${Math.max(1, values.length)}d${faces}`,
      values,
      total: Number.isFinite(Number(die?.total)) ? Math.floor(Number(die.total)) : values.reduce((sum: number, value: number) => sum + value, 0)
    });
  }
  return rows;
};

const buildCheckChatContent = async (params: {
  actor: any;
  label: string;
  rollTotal: number;
  totalModifier: number;
  roll: any;
  outcome: CheckOutcome | null;
  dc: number | null;
  naturalD20: number | null;
  targetInfoLabel: string;
  breakdownTags: string[];
  damageButton: {
    formula: string;
    itemName?: string;
    itemId?: string;
  } | null;
  showSecondChance: boolean;
}) => {
  const { actor, label, rollTotal, totalModifier, roll, outcome, dc, targetInfoLabel, breakdownTags, damageButton } = params;
  const formulaLabel = buildFormulaLabel(totalModifier);
  const diceRows = getDiceRows(roll);
  const safeTags = breakdownTags.map((entry) => String(entry ?? "").trim()).filter(Boolean);

  const hideTargetInfoAsSecret = (() => {
    try {
      return Boolean(game.settings?.get?.(SYSTEM_ID, "gmSecretTargetInfo"));
    } catch (_error) {
      return false;
    }
  })();

  const normalizedDiceRows = diceRows.map((row) => ({
    ...row,
    hasValues: row.values.length > 0
  }));
  const normalizedTags = safeTags.map((tag) => ({ label: tag }));
  const defaultTag = `${localize("RMRPG.Dialogs.Roll.Value")} ${formatSigned(totalModifier)}`;
  const normalizedTargetInfoLabel = String(targetInfoLabel || (dc !== null ? `DC ${dc}` : "")).trim();
  const hasDamageButton = Boolean(damageButton && String(damageButton.formula ?? "").trim());

  return renderChatCard("check", {
    ...getChatMeta(actor),
    label,
    formulaLabel,
    rollTotal,
    diceRows: normalizedDiceRows,
    hasDiceRows: normalizedDiceRows.length > 0,
    tags: normalizedTags,
    hasTags: normalizedTags.length > 0,
    defaultTag,
    showOutcome: dc !== null && Boolean(outcome),
    outcomeClass: outcome === "success" || outcome === "critical-success" ? "is-success" : "is-failure",
    outcomeLabel: outcome ? localize(OUTCOME_LABEL_KEY[outcome]) : "",
    targetInfoLabel: normalizedTargetInfoLabel,
    showSecretTargetInfo: hideTargetInfoAsSecret && Boolean(normalizedTargetInfoLabel),
    hasDamageButton,
    damageLabel: localize("RMRPG.Actor.Actions.Damage"),
    damageFormula: String(damageButton?.formula ?? ""),
    damageActorId: String(actor?.id ?? ""),
    damageItemName: String(damageButton?.itemName ?? ""),
    damageItemId: String(damageButton?.itemId ?? ""),
    showSecondChance: params.showSecondChance,
    secondChanceLabel: localize("RMRPG.Protagonism.SecondChance.Button")
  });
};

export const rollSkillOrDerivedCheck = async ({
  actor,
  label,
  totalModifier,
  dc = null,
  targetInfoLabel = "",
  passosDeSucessos = 0,
  passosDeFalha = 0,
  breakdownTags = [],
  damageButton = null,
  minDie = null,
  isSecondChance = false,
  attack = null,
  upgradeSuccessToCritical = false
}: RollCheckOptions): Promise<CheckResult> => {
  const total = Number.isFinite(Number(totalModifier)) ? Math.floor(Number(totalModifier)) : 0;
  const safeMinDie = Number.isFinite(Number(minDie)) && Number(minDie) > 1 ? Math.min(20, Math.floor(Number(minDie))) : null;
  const dieFormula = safeMinDie ? `1d20min${safeMinDie}` : "1d20";
  const roll = await new Roll(`${dieFormula} + @total`, { total }).evaluate();
  const rollTotal = Math.floor(Number(roll.total ?? 0));
  const naturalD20 = extractNaturalD20(roll);
  const normalizedDc = normalizeOptionalDc(dc);
  const successSteps = toStepValue(passosDeSucessos);
  const failureSteps = toStepValue(passosDeFalha);

  let outcome: CheckOutcome | null = null;
  if (normalizedDc !== null) {
    outcome = resolveCheckOutcome({
      total: rollTotal,
      dc: normalizedDc,
      naturalD20,
      successSteps,
      failureSteps
    });
    if (upgradeSuccessToCritical && outcome === "success") outcome = "critical-success";
  }

  // Segunda Chance (PP): oferecida a personagens jogadores em falhas ou em testes sem CD conhecida.
  const failed = outcome === "failure" || outcome === "critical-failure";
  const canOfferSecondChance = actor?.type === "player" && !isSecondChance && (normalizedDc === null || failed);

  const content = await buildCheckChatContent({
    actor,
    label,
    rollTotal,
    totalModifier: total,
    roll,
    outcome,
    dc: normalizedDc,
    naturalD20,
    targetInfoLabel: String(targetInfoLabel ?? "").trim(),
    breakdownTags,
    damageButton,
    showSecondChance: canOfferSecondChance
  });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content,
    flags: {
      [SYSTEM_ID]: {
        [CHECK_FLAG]: {
          actorUuid: String(actor?.uuid ?? ""),
          label,
          totalModifier: total,
          dc: normalizedDc,
          targetInfoLabel: String(targetInfoLabel ?? "").trim(),
          passosDeSucessos: successSteps,
          passosDeFalha: failureSteps,
          breakdownTags,
          damageButton,
          attack,
          outcome,
          isSecondChance: Boolean(isSecondChance),
          secondChanceUsed: false
        }
      }
    }
  });

  return {
    roll,
    total: rollTotal,
    dc: normalizedDc,
    naturalD20,
    outcome
  };
};
