import { fromUuidSync } from "../foundry/compat.js";
import { SYSTEM_ID } from "../constants.js";
import { localize } from "../sheets/global-functions/utils.js";
import {
  CONDITIONS_WITH_SOURCE_CHOICE,
  GRADED_CONDITIONS,
  isGradedCondition,
  SPECIAL_CONDITIONS,
  type ConditionId
} from "../rules/conditions.js";
import { clampGrade, mergeGrade, type ActiveCondition } from "../rules/condition-effects.js";

export const CONDITION_GRADE_FLAG = "grade";
export const CONDITION_DETAIL_FLAG = "detail";
export const DEAD_STATUS = "dead";
const SOCKET_NAME = `system.${SYSTEM_ID}`;

/** Ícones do núcleo do Foundry para cada condição. */
export const CONDITION_ICONS: Record<string, string> = {
  apodrecimento: "icons/svg/biohazard.svg",
  atordoado: "icons/svg/daze.svg",
  desprotegido: "icons/svg/downgrade.svg",
  dormindo: "icons/svg/sleep.svg",
  "efeito-continuo": "icons/svg/fire.svg",
  enfraquecido: "icons/svg/degen.svg",
  enfurecido: "icons/svg/blood.svg",
  lentidao: "icons/svg/frozen.svg",
  marcado: "icons/svg/target.svg",
  medo: "icons/svg/terror.svg",
  pesado: "icons/svg/paralysis.svg",
  cego: "icons/svg/blind.svg",
  surdo: "icons/svg/deaf.svg",
  confusao: "icons/svg/lightning.svg",
  derrubado: "icons/svg/falling.svg",
  desajeitado: "icons/svg/acid.svg",
  desprevenido: "icons/svg/eye.svg",
  drenado: "icons/svg/poison.svg",
  invisivel: "icons/svg/invisible.svg",
  indetectado: "icons/svg/silenced.svg",
  preso: "icons/svg/net.svg",
  incapacitado: "icons/svg/unconscious.svg",
  sobrecarregado: "icons/svg/upgrade.svg",
  fadigado: "icons/svg/sun.svg",
  condenado: "icons/svg/aura.svg",
  [DEAD_STATUS]: "icons/svg/skull.svg"
};

export const ALL_CONDITION_IDS: string[] = [...GRADED_CONDITIONS, ...SPECIAL_CONDITIONS];
const CONDITION_SET = new Set(ALL_CONDITION_IDS);

export const conditionName = (id: string) => localize(id === DEAD_STATUS ? "RMRPG.Conditions.Dead" : `RMRPG.Conditions.Names.${id}`);

export const conditionLabel = (id: string, grade = 1, detail = "") => {
  const base = conditionName(id);
  const gradeText = isGradedCondition(id) ? ` ${clampGrade(grade)}º` : "";
  const detailText = detail ? ` (${detailLabel(id, detail)})` : "";
  return `${base}${gradeText}${detailText}`;
};

const DAMAGE_TYPE_KEYS: Record<string, string> = {
  physical: "RMRPG.Item.Weapon.DamageType.Physical",
  elemental: "RMRPG.Item.Weapon.DamageType.Elemental",
  mental: "RMRPG.Item.Weapon.DamageType.Mental",
  deteriorating: "RMRPG.Item.Weapon.DamageType.Deteriorating"
};
const DERIVED_KEYS: Record<string, string> = {
  reflexo: "RMRPG.Actor.Derived.Reflexo",
  vigor: "RMRPG.Actor.Derived.Vigor",
  determinacao: "RMRPG.Actor.Derived.Determinacao"
};

export const detailLabel = (id: string, detail: string) => {
  if (!detail) return "";
  if (DAMAGE_TYPE_KEYS[detail]) return localize(DAMAGE_TYPE_KEYS[detail]);
  if (DERIVED_KEYS[detail]) return localize(DERIVED_KEYS[detail]);
  if (id === "drenado") return `−${detail} HP`;
  return detail;
};

/** Que tipo de escolha da fonte a condição pede (para o formulário). */
export const detailKind = (id: string): "damage-type" | "derived" | "number" | "text" | null => {
  if (id === "desprotegido" || id === "efeito-continuo") return "damage-type";
  if (id === "enfraquecido") return "derived";
  if (id === "drenado") return "number";
  if (id === "enfurecido" || id === "medo" || id === "marcado") return "text";
  return CONDITIONS_WITH_SOURCE_CHOICE.has(id) ? "text" : null;
};

/** Registra as condições do livro como efeitos de status (ícones no token e no HUD). */
export const registerStatusEffects = () => {
  const config: any = CONFIG;
  config.statusEffects = [
    { id: DEAD_STATUS, name: "RMRPG.Conditions.Dead", img: CONDITION_ICONS[DEAD_STATUS] },
    ...ALL_CONDITION_IDS.map((id) => ({ id, name: `RMRPG.Conditions.Names.${id}`, img: CONDITION_ICONS[id] ?? "icons/svg/aura.svg" }))
  ];
  config.specialStatusEffects ??= {};
  config.specialStatusEffects.DEFEATED = DEAD_STATUS;
  config.specialStatusEffects.INVISIBLE = "invisivel";
};

/** Lê as condições ativas do ator (efeitos com status do sistema). */
export const readActorConditions = (actor: any): ActiveCondition[] => {
  const result: ActiveCondition[] = [];
  const effects: any[] = actor?.effects?.contents ?? (Array.isArray(actor?.effects) ? actor.effects : []);
  for (const effect of effects) {
    if (effect?.disabled) continue;
    const statuses: Iterable<string> = effect?.statuses ?? [];
    for (const status of statuses) {
      if (!CONDITION_SET.has(status)) continue;
      result.push({
        id: status,
        grade: clampGrade(effect.getFlag?.(SYSTEM_ID, CONDITION_GRADE_FLAG) ?? effect.flags?.[SYSTEM_ID]?.[CONDITION_GRADE_FLAG] ?? 1),
        detail: String(effect.getFlag?.(SYSTEM_ID, CONDITION_DETAIL_FLAG) ?? effect.flags?.[SYSTEM_ID]?.[CONDITION_DETAIL_FLAG] ?? "")
      });
    }
  }
  return result;
};

export const findConditionEffect = (actor: any, id: string) =>
  (actor?.effects?.contents ?? []).find((effect: any) => effect?.statuses?.has?.(id)) ?? null;

export const hasCondition = (actor: any, id: string) => Boolean(findConditionEffect(actor, id));

type SetOptions = { grade?: number; detail?: string; merge?: boolean; silent?: boolean };

/** Aplica (ou aumenta) uma condição. Mesmo nome: vale o maior grau. */
export const setCondition = async (actor: any, id: ConditionId | typeof DEAD_STATUS, options: SetOptions = {}) => {
  if (!actor) return null;
  if (!actor.isOwner) return requestConditionFromGM(actor, id, options);
  const existing = findConditionEffect(actor, id);
  const graded = isGradedCondition(id);
  const incoming = clampGrade(options.grade ?? 1);
  if (existing) {
    const current = clampGrade(existing.getFlag(SYSTEM_ID, CONDITION_GRADE_FLAG) ?? 1);
    const grade = graded ? (options.merge === false ? incoming : mergeGrade(current, incoming)) : 1;
    const detail = options.detail ?? String(existing.getFlag(SYSTEM_ID, CONDITION_DETAIL_FLAG) ?? "");
    await existing.update({
      name: conditionLabel(id, grade, detail),
      [`flags.${SYSTEM_ID}.${CONDITION_GRADE_FLAG}`]: grade,
      [`flags.${SYSTEM_ID}.${CONDITION_DETAIL_FLAG}`]: detail
    });
    return existing;
  }
  const grade = graded ? incoming : 1;
  const detail = options.detail ?? "";
  const created = await actor.createEmbeddedDocuments("ActiveEffect", [
    {
      name: conditionLabel(id, grade, detail),
      img: CONDITION_ICONS[id] ?? "icons/svg/aura.svg",
      statuses: [id],
      flags: { [SYSTEM_ID]: { [CONDITION_GRADE_FLAG]: grade, [CONDITION_DETAIL_FLAG]: detail } }
    }
  ]);
  return created?.[0] ?? null;
};

export const removeCondition = async (actor: any, id: string) => {
  if (!actor) return;
  const ids = (actor.effects?.contents ?? []).filter((effect: any) => effect?.statuses?.has?.(id)).map((effect: any) => effect.id);
  if (!ids.length) return;
  if (!actor.isOwner) {
    emitConditionRequest(actor, id, { remove: true });
    return;
  }
  await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
};

/** Sobe ou desce um grau; em 0 a condição termina. */
export const changeConditionGrade = async (actor: any, id: string, delta: number) => {
  const effect = findConditionEffect(actor, id);
  if (!effect) return;
  const current = clampGrade(effect.getFlag(SYSTEM_ID, CONDITION_GRADE_FLAG) ?? 1);
  const next = current + Math.trunc(delta);
  if (next <= 0) {
    await removeCondition(actor, id);
    return;
  }
  await setCondition(actor, id as ConditionId, { grade: next, merge: false });
};

/* ------------------------------------------------------------------ */
/* Aplicação via Mestre (quem aplica não é dono do alvo)                 */
/* ------------------------------------------------------------------ */

type ConditionSocketMessage = {
  type: "applyCondition";
  payload: { actorUuid: string; id: string; grade?: number; detail?: string; remove?: boolean };
};

const getActiveGM = () => {
  const users: any = (game as any).users;
  return users?.activeGM ?? users?.find?.((user: any) => user.isGM && user.active) ?? null;
};

const emitConditionRequest = (actor: any, id: string, payload: { grade?: number; detail?: string; remove?: boolean }) => {
  if (!getActiveGM()) {
    ui.notifications?.warn(localize("RMRPG.Attack.NoActiveGM"));
    return;
  }
  (game as any).socket?.emit(SOCKET_NAME, {
    type: "applyCondition",
    payload: { actorUuid: String(actor.uuid ?? ""), id, ...payload }
  } satisfies ConditionSocketMessage);
};

const requestConditionFromGM = async (actor: any, id: string, options: SetOptions) => {
  emitConditionRequest(actor, id, { grade: options.grade, detail: options.detail });
  return null;
};

export const registerConditionSocket = () => {
  (game as any).socket?.on(SOCKET_NAME, async (message: ConditionSocketMessage) => {
    if (message?.type !== "applyCondition") return;
    const gm = getActiveGM();
    if (!gm || gm.id !== game.user?.id) return;
    let doc: any = null;
    try {
      doc = fromUuidSync(message.payload.actorUuid);
    } catch (_error) {
      doc = null;
    }
    const actor = doc?.documentName === "Actor" ? doc : doc?.actor ?? null;
    if (!actor) return;
    if (message.payload.remove) {
      await removeCondition(actor, message.payload.id);
      return;
    }
    await setCondition(actor, message.payload.id as ConditionId, { grade: message.payload.grade, detail: message.payload.detail });
  });
};

/** Efeito criado pelo HUD do token: garante o grau 1 e o nome com o grau. */
export const registerConditionHooks = () => {
  Hooks.on("preCreateActiveEffect", (effect: any) => {
    const statuses: string[] = Array.from(effect?.statuses ?? effect?._source?.statuses ?? []);
    const id = statuses.find((status) => CONDITION_SET.has(status));
    if (!id) return;
    const grade = effect.getFlag?.(SYSTEM_ID, CONDITION_GRADE_FLAG);
    if (grade !== undefined && grade !== null) return;
    effect.updateSource({
      name: conditionLabel(id, 1, ""),
      [`flags.${SYSTEM_ID}.${CONDITION_GRADE_FLAG}`]: 1,
      [`flags.${SYSTEM_ID}.${CONDITION_DETAIL_FLAG}`]: ""
    });
  });
};
