import { ChatMessage, CombatDocument, Roll } from "../foundry/compat.js";
import { SYSTEM_ID } from "../constants.js";
import { localize } from "../sheets/global-functions/utils.js";
import { postNotice } from "../actions/notice.js";
import { changeConditionGrade, conditionLabel, hasCondition, readActorConditions } from "../actions/conditions.js";
import { actorFollowsDeathRules, getDeathState, rollDeathCheck } from "../actions/death.js";
import { conditionsToCheck, continuousDamageParts, resolveConditionCheck } from "../rules/condition-effects.js";
import { applyDamageToActor } from "../sheets/player/rolls/damage-apply.js";
export const CONDITION_AUTOMATION_SETTING = "conditionAutomation";
export const isConditionAutomationEnabled = () => {
    try {
        return game.settings.get(SYSTEM_ID, CONDITION_AUTOMATION_SETTING) !== false;
    }
    catch (_error) {
        return true;
    }
};
const isActiveGM = () => {
    const users = game.users;
    const gm = users?.activeGM ?? users?.find?.((user) => user.isGM && user.active);
    return Boolean(gm && gm.id === game.user?.id);
};
const CONFUSION_RESULT_KEYS = [
    "",
    "RMRPG.Conditions.Confusion.1",
    "RMRPG.Conditions.Confusion.2",
    "RMRPG.Conditions.Confusion.3",
    "RMRPG.Conditions.Confusion.4",
    "RMRPG.Conditions.Confusion.5",
    "RMRPG.Conditions.Confusion.6"
];
/** Início do turno: Checagem de Morte (0 HP) e Confusão (1d6). */
export const runStartOfTurn = async (actor) => {
    if (!actor)
        return;
    const hp = Math.floor(Number(actor.system?.hp?.value ?? 0));
    const death = getDeathState(actor);
    if (hp <= 0 && actorFollowsDeathRules(actor) && !death.dead && !death.stable) {
        await rollDeathCheck(actor);
    }
    if (hasCondition(actor, "confusao")) {
        const roll = await new Roll("1d6").evaluate();
        const value = Math.min(6, Math.max(1, Math.floor(Number(roll.total ?? 1))));
        await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor: localize("RMRPG.Conditions.Names.confusao") });
        await postNotice(actor, { title: localize("RMRPG.Conditions.Names.confusao"), description: localize(CONFUSION_RESULT_KEYS[value]) });
    }
};
/** Fim do turno: dano de Efeito Contínuo e uma Checagem (CD 10) para cada condição com graus. */
export const runEndOfTurn = async (actor) => {
    if (!actor)
        return;
    const conditions = readActorConditions(actor);
    const parts = continuousDamageParts(conditions);
    if (parts.length) {
        await applyDamageToActor(actor, {
            targetUuid: String(actor.uuid ?? ""),
            sourceActorUuid: String(actor.uuid ?? ""),
            sourceLabel: localize("RMRPG.Conditions.Names.efeito-continuo"),
            parts,
            multiplier: 1,
            piercing: 0,
            soak: false
        });
    }
    const toCheck = conditionsToCheck(readActorConditions(actor));
    if (!toCheck.length)
        return;
    const lines = [];
    for (const condition of toCheck) {
        const roll = await new Roll("1d20").evaluate();
        const value = Math.floor(Number(roll.total ?? 0));
        const result = resolveConditionCheck(condition.grade, value);
        if (result.success)
            await changeConditionGrade(actor, condition.id, -1);
        lines.push({
            label: conditionLabel(condition.id, condition.grade, ""),
            value: `${value} — ${result.ended
                ? localize("RMRPG.Conditions.Check.Ended")
                : result.success
                    ? localize("RMRPG.Conditions.Check.Reduced", { grade: result.next })
                    : localize("RMRPG.Conditions.Check.Kept")}`
        });
    }
    await postNotice(actor, {
        title: localize("RMRPG.Conditions.Check.Title"),
        subtitle: localize("RMRPG.Conditions.Check.Subtitle"),
        lines
    });
};
/** Checagens manuais (botão na aba Efeitos) quando a automação estiver desligada. */
export const runManualConditionChecks = async (actor) => runEndOfTurn(actor);
export class RMRPGCombat extends CombatDocument {
    async _onStartTurn(combatant, ...rest) {
        await super._onStartTurn?.call(this, combatant, ...rest);
        if (!isConditionAutomationEnabled() || !isActiveGM())
            return;
        try {
            await runStartOfTurn(combatant?.actor);
        }
        catch (error) {
            console.error(`${SYSTEM_ID} | Falha no início do turno`, error);
        }
    }
    async _onEndTurn(combatant, ...rest) {
        await super._onEndTurn?.call(this, combatant, ...rest);
        if (!isConditionAutomationEnabled() || !isActiveGM())
            return;
        try {
            await runEndOfTurn(combatant?.actor);
        }
        catch (error) {
            console.error(`${SYSTEM_ID} | Falha no fim do turno`, error);
        }
    }
}
