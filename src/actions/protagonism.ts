import { localize } from "../sheets/global-functions/utils.js";
import { escapeHtml } from "../sheets/player/item-summary.js";
import { openFormDialog } from "../ui/dialogs/form-dialog.js";
import { clampProtagonism, GENERAL_PP_USES, isAspect, type AspectId } from "../rules/protagonism.js";
import { postNotice } from "./notice.js";

export type PpUse = {
  id: string;
  name: string;
  description: string;
  /** Usos que só podem ser ativados de outro lugar (ex.: Segunda Chance, no cartão da rolagem). */
  available: boolean;
  hint?: string;
};

const GENERAL_KEYS: Record<string, string> = {
  stillFight: "StillFight",
  secondChance: "SecondChance",
  adrenaline: "Adrenaline",
  rekindle: "Rekindle"
};

const aspectKey = (aspect: AspectId) => `RMRPG.Aspects.${aspect}`;

export const getCurrentProtagonism = (actor: any) => clampProtagonism(Number(actor?.system?.player?.protagonismPoints ?? 0));

export const listPpUses = (actor: any): PpUse[] => {
  const uses: PpUse[] = GENERAL_PP_USES.map((id) => ({
    id,
    name: localize(`RMRPG.Protagonism.${GENERAL_KEYS[id]}.Name`),
    description: localize(`RMRPG.Protagonism.${GENERAL_KEYS[id]}.Description`),
    available: id !== "secondChance",
    hint: id === "secondChance" ? localize("RMRPG.Protagonism.SecondChance.Hint") : undefined
  }));

  const aspect = actor?.system?.player?.aspect;
  if (isAspect(aspect)) {
    for (const index of [1, 2]) {
      uses.push({
        id: `aspect:${aspect}:${index}`,
        name: `${localize(`${aspectKey(aspect)}.Name`)} — ${localize("RMRPG.Protagonism.AspectUse")} ${index}`,
        description: localize(`${aspectKey(aspect)}.Use${index}`),
        available: true
      });
    }
  }
  return uses;
};

/** Gasta 1 PP. Retorna false se não houver pontos. */
export const spendProtagonism = async (actor: any) => {
  const current = getCurrentProtagonism(actor);
  if (current <= 0) {
    ui.notifications?.warn(localize("RMRPG.Protagonism.NoPoints"));
    return false;
  }
  await actor.update({ "system.player.protagonismPoints": current - 1 });
  return true;
};

const removeAllConditions = async (actor: any) => {
  const ids = (actor.effects?.contents ?? [])
    .filter((effect: any) => (effect.statuses?.size ?? 0) > 0)
    .map((effect: any) => effect.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
};

export const usePp = async (actor: any, useId: string) => {
  if (!actor || actor.type !== "player") return;
  const use = listPpUses(actor).find((entry) => entry.id === useId);
  if (!use) return;
  if (!use.available) {
    ui.notifications?.info(use.hint ?? use.description);
    return;
  }

  const lines: Array<{ label: string; value: string | number }> = [];

  if (useId === "stillFight") {
    const hp = Math.floor(Number(actor.system?.hp?.value ?? 0));
    if (hp > 0) {
      ui.notifications?.warn(localize("RMRPG.Protagonism.StillFight.NeedsZeroHp"));
      return;
    }
    if (!(await spendProtagonism(actor))) return;
    await actor.update({ "system.hp.value": 1 });
    await removeAllConditions(actor);
    lines.push({ label: localize("RMRPG.Actor.HitPoints"), value: "0 → 1" });
  } else if (useId === "rekindle") {
    const reiki = actor.system?.player?.reiki ?? {};
    const current = Math.floor(Number(reiki.current ?? 0));
    const max = Math.floor(Number(reiki.max ?? 0));
    if (current >= max) {
      ui.notifications?.warn(localize("RMRPG.Protagonism.Rekindle.Full"));
      return;
    }
    if (!(await spendProtagonism(actor))) return;
    await actor.update({ "system.player.reiki.current": current + 1 });
    lines.push({ label: localize("RMRPG.Actor.Player.ReikiCharges"), value: `${current} → ${current + 1}/${max}` });
  } else {
    if (!(await spendProtagonism(actor))) return;
  }

  lines.push({ label: localize("RMRPG.Actor.Player.ProtagonismPoints"), value: getCurrentProtagonism(actor) });
  await postNotice(actor, {
    title: use.name,
    subtitle: localize("RMRPG.Protagonism.Used"),
    description: use.description,
    lines,
    cardClass: "rmrpg-pp-card"
  });
};

export const openProtagonismDialog = async (actor: any) => {
  if (!actor || actor.type !== "player") return;
  const uses = listPpUses(actor);
  const points = getCurrentProtagonism(actor);
  const firstAvailable = uses.find((use) => use.available)?.id ?? "";

  const options = uses
    .map(
      (use) => `
        <label class="rmrpg-pp-option ${use.available ? "" : "is-disabled"}">
          <input type="radio" name="ppUse" value="${escapeHtml(use.id)}" ${use.id === firstAvailable ? "checked" : ""} ${
            use.available ? "" : "disabled"
          } />
          <span class="rmrpg-pp-option-text">
            <strong>${escapeHtml(use.name)}</strong>
            <span>${escapeHtml(use.description)}</span>
            ${use.hint ? `<em>${escapeHtml(use.hint)}</em>` : ""}
          </span>
        </label>`
    )
    .join("");

  const aspectHint = isAspect(actor.system?.player?.aspect) ? "" : `<p class="notes">${escapeHtml(localize("RMRPG.Protagonism.NoAspect"))}</p>`;

  const choice = await openFormDialog<string>({
    title: `${localize("RMRPG.Protagonism.DialogTitle")} (${points})`,
    content: `<form class="rmrpg-dialog-form rmrpg-pp-dialog">${aspectHint}${options}</form>`,
    submitButton: { key: "use", label: localize("RMRPG.Protagonism.Use"), icon: "<i class='fas fa-star'></i>" },
    submit: (html) => String(html.find("[name='ppUse']:checked").val() ?? "")
  });
  if (!choice) return;
  await usePp(actor, choice);
};
