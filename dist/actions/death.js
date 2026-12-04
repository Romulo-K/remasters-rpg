import { Roll, ChatMessage } from "../foundry/compat.js";
import { SYSTEM_ID } from "../constants.js";
import { localize } from "../sheets/global-functions/utils.js";
import { normalizeSummonConfig } from "../rules/summon.js";
import { postNotice } from "./notice.js";
import { conditionRollModifiers, DEATH_CHECK_DC, deathFailureFromDamage, emptyDeathState, followsDeathRules, normalizeDeathState, resolveDeathCheck, ZERO_HP_CONDITIONS } from "../rules/condition-effects.js";
import { DEAD_STATUS, readActorConditions, removeCondition, setCondition } from "./conditions.js";
export const getDeathState = (actor) => normalizeDeathState(actor?.system?.death);
export const actorFollowsDeathRules = (actor) => followsDeathRules(String(actor?.type ?? ""), Boolean(actor?.system?.relevant));
const saveDeathState = async (actor, state) => {
    await actor.update({
        "system.death.successes": state.successes,
        "system.death.failures": state.failures,
        "system.death.stable": state.stable,
        "system.death.dead": state.dead
    });
};
/** Marca o ator como morto/derrotado (token e rastreador de combate). */
const markDefeated = async (actor) => {
    try {
        if (typeof actor.toggleStatusEffect === "function") {
            await actor.toggleStatusEffect(DEAD_STATUS, { active: true, overlay: true });
        }
        else {
            await setCondition(actor, DEAD_STATUS);
        }
    }
    catch (error) {
        console.warn(`${SYSTEM_ID} | Não foi possível aplicar o status Morto`, error);
    }
    const combat = game.combat;
    const combatants = combat?.combatants?.filter?.((entry) => entry.actor === actor || entry.actor?.uuid === actor.uuid) ?? [];
    for (const combatant of combatants) {
        if (combatant.isOwner && !combatant.isDefeated)
            await combatant.update({ defeated: true });
    }
};
/** Chegou a 0 HP: Derrubado + Incapacitado e solta o que estava empunhando. PN secundário cai direto. */
export const handleDropToZero = async (actor) => {
    if (!actor?.isOwner)
        return;
    // Aliados (livro, pág. 135): o de habilidade se dissipa; o de vantagem com Inquebrável entra em Torpor ou foge.
    if (actor.type === "summon") {
        const config = normalizeSummonConfig(actor.system?.summon);
        if (config.origin === "ability") {
            await markDefeated(actor);
            await actor.update({ "system.summon.evoked": false });
            await postNotice(actor, { title: localize("RMRPG.Death.Title"), description: localize("RMRPG.Summon.Dissipated", { name: actor.name }) });
            return;
        }
        if (config.traits.some((entry) => entry.id === "inquebravel")) {
            await markDefeated(actor);
            await postNotice(actor, { title: localize("RMRPG.Death.Title"), description: localize("RMRPG.Summon.Unbreakable", { name: actor.name }) });
            return;
        }
    }
    if (!actorFollowsDeathRules(actor)) {
        await markDefeated(actor);
        await postNotice(actor, {
            title: localize("RMRPG.Death.Title"),
            description: localize("RMRPG.Death.SecondaryNpcDown", { name: actor.name })
        });
        return;
    }
    for (const id of ZERO_HP_CONDITIONS)
        await setCondition(actor, id);
    const held = (actor.items?.contents ?? []).filter((item) => ["weapon", "item", "consumable", "misc"].includes(item.type) && String(item.system?.status ?? "") === "hand");
    if (held.length) {
        await actor.updateEmbeddedDocuments("Item", held.map((item) => ({ _id: item.id, "system.status": "dropped" })));
    }
    await saveDeathState(actor, emptyDeathState());
    await postNotice(actor, {
        title: localize("RMRPG.Death.Title"),
        description: localize("RMRPG.Death.DroppedToZero", { name: actor.name }),
        lines: held.length ? [{ label: localize("RMRPG.Death.DroppedItems"), value: held.map((item) => item.name).join(", ") }] : []
    });
};
/** Recuperou HP durante as checagens: estabiliza e perde Incapacitado. */
export const handleRecoveredFromZero = async (actor) => {
    if (!actor?.isOwner)
        return;
    const state = getDeathState(actor);
    if (state.dead)
        return;
    await removeCondition(actor, "incapacitado");
    await saveDeathState(actor, emptyDeathState());
};
/** Checagem de Morte: 1d20 sem modificadores (Condenado −2), CD 10. */
export const rollDeathCheck = async (actor) => {
    if (!actor)
        return null;
    const hp = Math.floor(Number(actor.system?.hp?.value ?? 0));
    const state = getDeathState(actor);
    if (hp > 0 || state.dead || state.stable) {
        ui.notifications?.info(localize("RMRPG.Death.NoCheckNeeded"));
        return null;
    }
    const modifiers = conditionRollModifiers(readActorConditions(actor), { type: "death" });
    const modifier = modifiers.reduce((sum, entry) => sum + entry.value, 0);
    const roll = await new Roll("1d20 + @mod", { mod: modifier }).evaluate();
    const total = Math.floor(Number(roll.total ?? 0));
    const next = resolveDeathCheck(state, total);
    await saveDeathState(actor, next);
    const resultKey = next.dead ? "RMRPG.Death.Died" : next.stable ? "RMRPG.Death.Stabilized" : next.success ? "RMRPG.Death.Success" : "RMRPG.Death.Failure";
    await roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor }),
        flavor: `${localize("RMRPG.Death.CheckTitle")} (CD ${DEATH_CHECK_DC})${modifier ? ` · ${localize("RMRPG.Conditions.Names.condenado")} ${modifier}` : ""}`
    });
    await postNotice(actor, {
        title: localize("RMRPG.Death.CheckTitle"),
        description: localize(resultKey, { name: actor.name }),
        lines: [
            { label: localize("RMRPG.Death.Successes"), value: `${next.stable ? 3 : next.successes}/3` },
            { label: localize("RMRPG.Death.Failures"), value: `${next.failures}/3` }
        ]
    });
    if (next.dead)
        await markDefeated(actor);
    return next;
};
/** Sofrer dano enquanto faz checagens: falha instantânea. */
export const registerDamageWhileDying = async (actor) => {
    if (!actor?.isOwner || !actorFollowsDeathRules(actor))
        return;
    const state = getDeathState(actor);
    if (state.dead)
        return;
    const next = deathFailureFromDamage(state);
    await saveDeathState(actor, next);
    await postNotice(actor, {
        title: localize("RMRPG.Death.CheckTitle"),
        description: localize(next.dead ? "RMRPG.Death.Died" : "RMRPG.Death.DamageFailure", { name: actor.name }),
        lines: [{ label: localize("RMRPG.Death.Failures"), value: `${next.failures}/3` }]
    });
    if (next.dead)
        await markDefeated(actor);
};
/** Estabilizado há 30 minutos: recupera 1 HP e perde Incapacitado. */
export const recoverStabilized = async (actor) => {
    if (!actor?.isOwner)
        return;
    const state = getDeathState(actor);
    if (!state.stable)
        return;
    await actor.update({ "system.hp.value": 1 });
    await removeCondition(actor, "incapacitado");
    await saveDeathState(actor, emptyDeathState());
    await postNotice(actor, { title: localize("RMRPG.Death.Title"), description: localize("RMRPG.Death.Recovered", { name: actor.name }) });
};
/** Detecta quando o HP chega a 0 ou volta de 0 (só no cliente que fez a alteração). */
export const registerHpThresholdHooks = () => {
    Hooks.on("preUpdateActor", (actor, changes, options) => {
        if (foundry.utils.getProperty(changes, "system.hp.value") === undefined)
            return;
        options.rmrpgHpBefore = Math.floor(Number(actor.system?.hp?.value ?? 0));
    });
    Hooks.on("updateActor", async (actor, changes, options, userId) => {
        if (userId !== game.user?.id)
            return;
        if (options?.rmrpgMigration)
            return;
        const before = options?.rmrpgHpBefore;
        if (before === undefined)
            return;
        const after = Math.floor(Number(actor.system?.hp?.value ?? 0));
        if (before > 0 && after <= 0)
            await handleDropToZero(actor);
        else if (before <= 0 && after > 0)
            await handleRecoveredFromZero(actor);
    });
};
