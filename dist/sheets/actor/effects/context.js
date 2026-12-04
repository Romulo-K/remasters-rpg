import { SYSTEM_ID } from "../../../constants.js";
import { isGradedCondition } from "../../../rules/conditions.js";
import { DEATH_CHECKS_TO_RESOLVE } from "../../../rules/condition-effects.js";
import { ALL_CONDITION_IDS, CONDITION_ICONS, conditionLabel, conditionName, detailKind, readActorConditions } from "../../../actions/conditions.js";
import { actorFollowsDeathRules, getDeathState } from "../../../actions/death.js";
import { isConditionAutomationEnabled } from "../../../documents/combat.js";
const pips = (filled) => Array.from({ length: DEATH_CHECKS_TO_RESOLVE }, (_entry, index) => ({ filled: index < filled }));
export const applyEffectsContext = (context) => {
    const actor = context.actor;
    const loc = (key) => game.i18n.localize(key);
    const conditions = readActorConditions(actor);
    const damageTypeOptions = [
        { value: "", label: "—" },
        { value: "physical", label: loc("RMRPG.Item.Weapon.DamageType.Physical") },
        { value: "elemental", label: loc("RMRPG.Item.Weapon.DamageType.Elemental") },
        { value: "mental", label: loc("RMRPG.Item.Weapon.DamageType.Mental") },
        { value: "deteriorating", label: loc("RMRPG.Item.Weapon.DamageType.Deteriorating") }
    ];
    const derivedOptions = [
        { value: "", label: "—" },
        { value: "reflexo", label: loc("RMRPG.Actor.Derived.Reflexo") },
        { value: "vigor", label: loc("RMRPG.Actor.Derived.Vigor") },
        { value: "determinacao", label: loc("RMRPG.Actor.Derived.Determinacao") }
    ];
    context.conditionRows = conditions.map((entry) => {
        const kind = detailKind(entry.id);
        return {
            id: entry.id,
            label: conditionLabel(entry.id, entry.grade, entry.detail),
            name: conditionName(entry.id),
            img: CONDITION_ICONS[entry.id] ?? "icons/svg/aura.svg",
            grade: entry.grade,
            graded: isGradedCondition(entry.id),
            canIncrease: isGradedCondition(entry.id) && entry.grade < 4,
            detail: entry.detail,
            detailIsSelect: kind === "damage-type" || kind === "derived",
            detailIsNumber: kind === "number",
            detailIsText: kind === "text",
            detailOptions: kind === "damage-type" ? damageTypeOptions : kind === "derived" ? derivedOptions : [],
            hint: loc(`RMRPG.Conditions.Hints.${entry.id}`)
        };
    });
    context.conditionChips = conditions.map((entry) => ({
        id: entry.id,
        label: conditionLabel(entry.id, entry.grade, entry.detail),
        img: CONDITION_ICONS[entry.id] ?? "icons/svg/aura.svg"
    }));
    context.hasConditions = conditions.length > 0;
    const activeIds = new Set(conditions.map((entry) => entry.id));
    context.addConditionOptions = ALL_CONDITION_IDS.filter((id) => !activeIds.has(id)).map((id) => ({
        value: id,
        label: `${conditionName(id)}${isGradedCondition(id) ? "" : ` (${loc("RMRPG.Conditions.Special")})`}`
    }));
    context.otherEffects = (actor.effects?.contents ?? [])
        .filter((effect) => !Array.from(effect.statuses ?? []).some((status) => ALL_CONDITION_IDS.includes(status) || status === "dead"))
        .map((effect) => ({ id: effect.id, name: effect.name, img: effect.img, disabled: Boolean(effect.disabled) }));
    const hp = Math.floor(Number(actor.system?.hp?.value ?? 0));
    const death = getDeathState(actor);
    const follows = actorFollowsDeathRules(actor);
    context.deathTracker = {
        show: hp <= 0 && follows,
        successes: pips(death.successes),
        failures: pips(death.failures),
        stable: death.stable,
        dead: death.dead,
        canRoll: hp <= 0 && !death.stable && !death.dead
    };
    context.isDead = death.dead || Boolean(actor.statuses?.has?.("dead"));
    context.showRelevantToggle = actor.type !== "player";
    context.isRelevant = Boolean(actor.system?.relevant);
    context.conditionAutomation = isConditionAutomationEnabled();
    context.conditionFlagScope = SYSTEM_ID;
};
