import type { RollModifier } from "../../actor/config.js";
import { localize } from "../../global-functions/utils.js";
import { formatSigned } from "../../../utils/text.js";

export type TargetDcInfo = {
  dc: number | null;
  targetInfoLabel: string;
};

export const resolveTargetDc = (): TargetDcInfo => {
  const targets = Array.from(game.user?.targets ?? []);
  const token: any = targets[0] ?? null;
  if (!token?.actor) return { dc: null, targetInfoLabel: "" };
  const raw = Number(token.actor.system?.defense?.calculated ?? token.actor.system?.defense?.value);
  if (!Number.isFinite(raw)) return { dc: null, targetInfoLabel: "" };
  const dc = Math.floor(raw);
  const targetLabel = String(token.actor?.name ?? token.name ?? "").trim();
  const defenseLabel = localize("RMRPG.Actor.Defense.Title");
  return {
    dc,
    targetInfoLabel: targetLabel ? `${targetLabel} ${defenseLabel} ${dc}` : `${defenseLabel} ${dc}`
  };
};

export const buildBreakdownTags = (modifiers: RollModifier[]) =>
  modifiers
    .filter((modifier) => modifier.checked)
    .map((modifier) => `${modifier.name} ${formatSigned(Math.floor(Number(modifier.value ?? 0)))}`);
