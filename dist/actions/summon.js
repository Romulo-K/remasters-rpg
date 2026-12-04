/**
 * Aliados em jogo (livro, págs. 135–146):
 * - golpes do aliado viram armas gerenciadas (ataque, dano, PRA e traços usam o fluxo normal);
 * - Comandar: 1 vez por rodada, o aliado realiza duas ações e recupera as reações;
 * - Reevocação: volta com metade do HP máximo e as mesmas cargas de reiki;
 * - Aliados não entram na ordem de iniciativa;
 * - Rank sempre igual ao do comandante (recalculado quando o comandante muda).
 */
import { SYSTEM_ID, RANK_BONUS_BY_RANK } from "../constants.js";
import { normalizeSummonConfig, summonStrikes } from "../rules/summon.js";
import { localize } from "../sheets/global-functions/utils.js";
import { postNotice } from "./notice.js";
export const SUMMON_STRIKE_FLAG = "summonStrike";
export const SUMMON_COMMAND_FLAG = "summonCommand";
const strikeKey = (strike) => `${strike.role}:${strike.index}:${strike.key}`;
export const isSummonStrike = (item) => Boolean(item?.getFlag?.(SYSTEM_ID, SUMMON_STRIKE_FLAG) ?? item?.flags?.[SYSTEM_ID]?.[SUMMON_STRIKE_FLAG]);
const strikeName = (strike) => {
    const base = localize(`RMRPG.Summon.Strikes.${strike.key}`);
    if (strike.role === "adicional")
        return `${base} ${strike.index + 1}`;
    return base;
};
const STRIKE_ICONS = { melee: "icons/svg/sword.svg", ranged: "icons/svg/target.svg" };
/** Dados da arma gerenciada para um golpe. */
export const buildStrikeItemData = (strike, current) => {
    const ammoMax = Number(strike.ammo ?? 0);
    const currentAmmo = Number(current?.system?.weapon?.ammo?.value);
    const roleLabel = localize(`RMRPG.Summon.StrikeRoles.${strike.role}`);
    return {
        name: strikeName(strike),
        type: "weapon",
        img: current?.img ?? STRIKE_ICONS[strike.category],
        system: {
            description: `<p>${roleLabel}</p>`,
            quantity: 1,
            weight: 0,
            status: "hand",
            price: 0,
            weapon: {
                category: strike.category,
                range: strike.category === "melee" ? "melee" : String(strike.distance?.effective ?? 10),
                improvised: false,
                grip: "one",
                traits: strike.traits,
                distance: { effective: strike.distance?.effective ?? 0, max: strike.distance?.max ?? 0 },
                ammo: { value: Number.isFinite(currentAmmo) ? Math.min(currentAmmo, ammoMax) : ammoMax, max: ammoMax },
                hit: { attribute: "auto", bonuses: current?.system?.weapon?.hit?.bonuses ?? [] },
                damage: {
                    attribute: "auto",
                    base: { dice: strike.dice, die: strike.die, type: strike.type },
                    bonuses: current?.system?.weapon?.damage?.bonuses ?? []
                }
            }
        },
        flags: { [SYSTEM_ID]: { [SUMMON_STRIKE_FLAG]: { key: strike.key, role: strike.role, index: strike.index } } }
    };
};
/** Diferenças relevantes entre a arma gerenciada e o golpe esperado. */
const strikeNeedsUpdate = (item, strike) => {
    const weapon = item.system?.weapon ?? {};
    const base = weapon.damage?.base ?? {};
    return (item.name !== strikeName(strike) ||
        Number(base.dice) !== strike.dice ||
        String(base.die) !== strike.die ||
        String(base.type) !== strike.type ||
        String(weapon.category) !== strike.category ||
        Number(weapon.ammo?.max ?? 0) !== Number(strike.ammo ?? 0) ||
        JSON.stringify(weapon.traits ?? []) !== JSON.stringify(strike.traits) ||
        String(item.system?.status) !== "hand");
};
/** Cria, atualiza ou remove as armas gerenciadas para bater com os golpes do aliado. */
export const syncSummonStrikes = async (actor) => {
    if (!actor || actor.type !== "summon" || !actor.isOwner)
        return;
    const config = normalizeSummonConfig(actor.system?.summon);
    const rank = String(actor.system?.rank?.value ?? "D");
    const desired = summonStrikes(config, rank);
    const desiredKeys = new Set(desired.map(strikeKey));
    const managed = (actor.items?.contents ?? []).filter((item) => isSummonStrike(item));
    const byKey = new Map();
    const toDelete = [];
    for (const item of managed) {
        const flag = item.getFlag(SYSTEM_ID, SUMMON_STRIKE_FLAG) ?? {};
        const key = strikeKey({ role: flag.role, index: Number(flag.index ?? 0), key: flag.key });
        if (!desiredKeys.has(key) || byKey.has(key))
            toDelete.push(item.id);
        else
            byKey.set(key, item);
    }
    const toCreate = [];
    const toUpdate = [];
    for (const strike of desired) {
        const existing = byKey.get(strikeKey(strike));
        if (!existing)
            toCreate.push(buildStrikeItemData(strike));
        else if (strikeNeedsUpdate(existing, strike)) {
            const data = buildStrikeItemData(strike, existing);
            toUpdate.push({ _id: existing.id, name: data.name, system: data.system });
        }
    }
    if (toDelete.length)
        await actor.deleteEmbeddedDocuments("Item", toDelete);
    if (toUpdate.length)
        await actor.updateEmbeddedDocuments("Item", toUpdate);
    if (toCreate.length)
        await actor.createEmbeddedDocuments("Item", toCreate);
};
/** Quem executa atualizações automáticas: o primeiro Narrador ativo; sem Narrador, quem fez a mudança. */
const isResponsibleUser = (userId) => {
    const activeGm = (game.users?.contents ?? []).filter((user) => user.active && user.isGM).sort((a, b) => (a.id < b.id ? -1 : 1))[0];
    if (activeGm)
        return activeGm.id === game.user?.id;
    return !userId || userId === game.user?.id;
};
export const summonsOf = (commanderId) => (game.actors?.contents ?? []).filter((actor) => actor.type === "summon" && String(actor._source?.system?.summon?.commander ?? "") === commanderId);
/** Recalcula aliados de um comandante (Rank, HP) e atualiza fichas abertas e golpes. */
const refreshSummonsOf = async (commanderId, userId) => {
    for (const summon of summonsOf(commanderId)) {
        summon.reset?.();
        if (summon.sheet?.rendered)
            summon.sheet.render();
        if (isResponsibleUser(userId))
            await syncSummonStrikes(summon);
    }
};
/* ------------------------------------------------------------------ */
/* Ações                                                                */
/* ------------------------------------------------------------------ */
/** Comandar: gasta a ação do comandante; o aliado realiza duas ações. Uma vez por rodada. */
export const commandSummon = async (actor) => {
    if (!actor || actor.type !== "summon")
        return;
    const combat = game.combat;
    const roundKey = combat?.started ? `${combat.id}:${combat.round}` : "";
    const last = String(actor.getFlag(SYSTEM_ID, SUMMON_COMMAND_FLAG) ?? "");
    if (roundKey && last === roundKey) {
        ui.notifications?.warn(localize("RMRPG.Summon.Command.AlreadyThisRound"));
        return;
    }
    if (roundKey)
        await actor.setFlag(SYSTEM_ID, SUMMON_COMMAND_FLAG, roundKey);
    const config = normalizeSummonConfig(actor.system?.summon);
    const commander = actor.system?.summon?.computed?.commander;
    const lines = [
        { label: localize("RMRPG.Summon.Command.Actions"), value: localize("RMRPG.Summon.Command.TwoActions") },
        { label: localize("RMRPG.Summon.Command.Reactions"), value: localize("RMRPG.Summon.Command.ReactionsRecovered") }
    ];
    if (combat?.started)
        lines.push({ label: localize("RMRPG.Summon.Command.Round"), value: String(combat.round) });
    const notes = [localize("RMRPG.Summon.Command.Reminder")];
    if (config.origin === "advantage")
        notes.push(localize("RMRPG.Summon.Command.AdvantageNote"));
    else
        notes.push(localize("RMRPG.Summon.Command.FirstEvocationNote"));
    await postNotice(actor, {
        title: localize("RMRPG.Summon.Command.Title"),
        subtitle: commander?.name ? game.i18n.format("RMRPG.Summon.Command.By", { name: commander.name }) : "",
        description: notes.join(" "),
        lines,
        cardClass: "rmrpg-summon-card"
    });
};
/** Reevocação: volta com metade do HP máximo; as cargas de reiki ficam como estavam. */
export const reevokeSummon = async (actor) => {
    if (!actor || actor.type !== "summon")
        return;
    const max = Math.max(1, Math.floor(Number(actor.system?.hp?.max ?? 1)));
    const half = Math.floor(max / 2);
    await actor.update({ "system.hp.value": half, "system.summon.evoked": true, "system.death.dead": false, "system.death.stable": false });
    await postNotice(actor, {
        title: localize("RMRPG.Summon.Reevoke.Title"),
        description: localize("RMRPG.Summon.Reevoke.Description"),
        lines: [{ label: localize("RMRPG.Actor.HitPoints"), value: `${half}/${max}` }],
        cardClass: "rmrpg-summon-card"
    });
};
/**
 * Limites de presença: no máximo um aliado de vantagem e, de habilidade, evocações ativas até o BR do comandante.
 */
export const presenceLimits = (commanderId) => {
    if (!commanderId)
        return null;
    const commander = game.actors?.get?.(commanderId);
    if (!commander)
        return null;
    const allies = summonsOf(commanderId);
    const advantage = allies.filter((ally) => normalizeSummonConfig(ally._source?.system?.summon).origin === "advantage").length;
    const evoked = allies.filter((ally) => {
        const summon = ally._source?.system?.summon ?? {};
        return normalizeSummonConfig(summon).origin === "ability" && summon.evoked !== false;
    }).length;
    const br = Number(commander.system?.rank?.bonus ?? RANK_BONUS_BY_RANK.D);
    return { advantage, evoked, maxEvoked: br, advantageOver: advantage > 1, evokedOver: evoked > br };
};
/* ------------------------------------------------------------------ */
/* Ganchos                                                              */
/* ------------------------------------------------------------------ */
const touchesSummonStrikes = (changes) => {
    const summon = changes?.system?.summon;
    return Boolean(summon && ("kind" in summon || "principal" in summon || "traits" in summon || "commander" in summon || "origin" in summon)) || "rank" in (changes?.system ?? {});
};
export const registerSummonHooks = () => {
    // Aliados não possuem turnos na ordem de iniciativa: agem quando comandados.
    Hooks.on("preCreateCombatant", (combatant, data) => {
        const actor = combatant?.actor ?? game.actors?.get?.(data?.actorId);
        if (actor?.type !== "summon")
            return;
        ui.notifications?.info(game.i18n.format("RMRPG.Summon.NoInitiative", { name: actor.name }));
        return false;
    });
    Hooks.on("createActor", async (actor, _options, userId) => {
        if (actor.type === "summon" && userId === game.user?.id)
            await syncSummonStrikes(actor);
    });
    Hooks.on("updateActor", async (actor, changes, _options, userId) => {
        if (actor.type === "summon" && userId === game.user?.id && touchesSummonStrikes(changes)) {
            await syncSummonStrikes(actor);
        }
        // Comandante mudou (evolução, Rank): recalcula seus aliados.
        if (actor.type !== "summon")
            await refreshSummonsOf(actor.id, userId);
    });
    Hooks.once("ready", async () => {
        // O comandante pode ter sido preparado depois do aliado no carregamento do mundo.
        for (const summon of (game.actors?.contents ?? []).filter((actor) => actor.type === "summon")) {
            summon.reset?.();
            if (isResponsibleUser())
                await syncSummonStrikes(summon);
        }
    });
};
