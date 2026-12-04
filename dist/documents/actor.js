import { ActorDocument, ChatMessage, Roll } from "../foundry/compat.js";
import { computeParryBonus, normalizeTraits } from "../rules/attacks.js";
import { dayDurationReikiPenalty } from "../rules/ability-rules.js";
import { applyWeakened, conditionMovement, conditionRollModifiers, defensePenalty, drainedReduction, exposedReduction, isOverloadedByCondition, normalizeDeathState, weakenedReduction } from "../rules/condition-effects.js";
import { readActorConditions } from "../actions/conditions.js";
import { autoFailsDerivedTest, conditionModifiersFor, conditionTotalFor } from "../actions/condition-modifiers.js";
import { postNotice } from "../actions/notice.js";
import { ACTIVE_ABILITY_FLAG, RANK_BONUS_BY_RANK, SYSTEM_ID } from "../constants.js";
import { calculateAbilityCost, normalizeAbilityData, sanitizeAbilityData } from "../abilities/rules.js";
import { resolveAbilityCategories } from "../abilities/category-links.js";
import { rollSkillOrDerivedCheck } from "../sheets/player/rolls/check.js";
import { DERIVED_CONFIG } from "../sheets/actor/config.js";
import { formatSigned } from "../sheets/global-functions/utils.js";
import { runCheckFlow } from "../sheets/player/rolls/flow.js";
import { createModifier, createSurgeModifier, REIKI_SURGE_MODIFIER_KEY } from "../sheets/player/rolls/modifiers.js";
import { computeInitiativeTiebreak } from "../rules/initiative.js";
import { ATTRIBUTE_KEYS, applyAttributeIncrease, computeAllowances, computeAttributeIncreases, computePcTotal, computePlayerHpMax, computeReikiMax, FINAL_TOUCHES, listAdvancements, rankFromEvolutions } from "../rules/progression.js";
import { computeCarriedWeight, computeCarryCapacity, computeEffectiveMovement, resolveEncumbrance } from "../rules/encumbrance.js";
import { clampProtagonism } from "../rules/protagonism.js";
import { preparePnData, prepareSummonData, readCommander, resolveSummonRank } from "../actors/prepare.js";
const EQUIPMENT_TYPES = new Set(["weapon", "consumable", "misc", "item"]);
export const ENCUMBRANCE_SETTING = "encumbranceRules";
/** Regra de carga ligada no mundo? (padrão: sim). */
const isEncumbranceRuleEnabled = () => {
    try {
        return game.settings.get(SYSTEM_ID, ENCUMBRANCE_SETTING) !== false;
    }
    catch (_error) {
        return true;
    }
};
const DERIVED_LABEL_BY_KEY = new Map(DERIVED_CONFIG.map((entry) => [entry.key, entry.labelKey]));
class RMRPGGenericActor extends ActorDocument {
    prepareDerivedData() {
        super.prepareDerivedData();
        const system = this.system ?? {};
        const rankState = this.resolveRankState(system);
        system.rank ??= {};
        system.rank.value = rankState.rank;
        system.rank.bonus = rankState.bonus;
        // Atributos: o valor salvo é a base; aumentos de evolução são somados em memória.
        system.attributes ??= {};
        for (const key of ATTRIBUTE_KEYS) {
            system.attributes[key] ??= {};
            const base = this.asNumber(system.attributes[key].value);
            system.attributes[key].base = base;
            system.attributes[key].increase = 0;
        }
        this.prepareProgression(system, rankState);
        system.hp ??= {};
        const rawHpMax = Number(system.hp.max);
        const safeHpMax = Number.isFinite(rawHpMax) ? Math.max(1, Math.floor(rawHpMax)) : 20;
        const rawHpValue = Number(system.hp.value);
        const safeHpValue = Number.isFinite(rawHpValue) ? Math.max(0, Math.floor(rawHpValue)) : safeHpMax;
        const rawHpTemp = Number(system.hp.temp);
        const safeHpTemp = Number.isFinite(rawHpTemp) ? Math.max(0, Math.floor(rawHpTemp)) : 0;
        // Condições ativas (efeitos com status do sistema) e seus efeitos mecânicos.
        const conditions = readActorConditions(this);
        system.conditions = conditions;
        system.death = normalizeDeathState(system.death);
        // Drenado: HP máximo reduzido até um Descanso.
        const drained = drainedReduction(conditions);
        const effectiveHpMax = Math.max(1, safeHpMax - drained);
        system.hp.drained = drained;
        system.hp.max = effectiveHpMax;
        system.hp.value = Math.min(safeHpValue, effectiveHpMax);
        system.hp.temp = safeHpTemp;
        const attributes = system.attributes ?? {};
        const corpo = this.asNumber(attributes.corpo?.value);
        const coordenacao = this.asNumber(attributes.coordenacao?.value);
        const agilidade = this.asNumber(attributes.agilidade?.value);
        const atencao = this.asNumber(attributes.atencao?.value);
        const mente = this.asNumber(attributes.mente?.value);
        const carisma = this.asNumber(attributes.carisma?.value);
        const derivedModifiers = system.derived?.modifiers ?? {};
        const reflexoMod = this.asNumber(derivedModifiers.reflexo);
        const determinacaoMod = this.asNumber(derivedModifiers.determinacao);
        const vigorMod = this.asNumber(derivedModifiers.vigor);
        const iniciativaMod = this.asNumber(derivedModifiers.iniciativa);
        const reflexoBase = (atencao + agilidade + coordenacao) / 2 + rankState.bonus;
        const determinacaoBase = (atencao + carisma + mente) / 2 + rankState.bonus;
        const vigorBase = (agilidade + coordenacao + corpo) / 2 + rankState.bonus;
        const iniciativaBase = atencao;
        const reflexo = this.roundDown(reflexoBase + reflexoMod);
        const determinacao = this.roundDown(determinacaoBase + determinacaoMod);
        const vigor = this.roundDown(vigorBase + vigorMod);
        const iniciativa = this.roundDown(iniciativaBase + iniciativaMod);
        system.derived ??= {};
        system.derived.modifiers ??= {};
        system.derived.modifiers.reflexo = reflexoMod;
        system.derived.modifiers.determinacao = determinacaoMod;
        system.derived.modifiers.vigor = vigorMod;
        system.derived.modifiers.iniciativa = iniciativaMod;
        system.derived.reflexo = reflexo;
        system.derived.determinacao = determinacao;
        system.derived.vigor = vigor;
        system.derived.iniciativa = iniciativa;
        // Enfraquecido: o atributo secundário escolhido cai pelo grau (mínimo 1).
        const weakened = weakenedReduction(conditions);
        if (weakened)
            system.derived[weakened.key] = applyWeakened(system.derived[weakened.key], weakened.value);
        system.movement ??= {};
        const rawMovementRate = Number(system.movement.rate);
        system.movement.rate = Number.isFinite(rawMovementRate) ? rawMovementRate : 5;
        // Capacidade de carga: 5 + Corpo. Acima dela, Sobrecarregado; 5 ou mais acima, movimento 0.
        const carriedItems = (this.items?.contents ?? [])
            .filter((item) => EQUIPMENT_TYPES.has(item.type))
            .map((item) => ({
            weight: Number(item.system?.weight ?? 0),
            quantity: Number(item.system?.quantity ?? 1),
            status: String(item.system?.status ?? "stowed")
        }));
        const carryCapacity = computeCarryCapacity(corpo);
        const carriedWeight = computeCarriedWeight(carriedItems);
        // Opções para ignorar a carga: regra desligada no mundo ou marcada na ficha.
        const ignoreEncumbrance = Boolean(system.ignoreEncumbrance) || !isEncumbranceRuleEnabled();
        const weightEncumbrance = ignoreEncumbrance
            ? { overloaded: false, immobile: false }
            : resolveEncumbrance(carriedWeight, carryCapacity);
        // A condição Sobrecarregado tem o mesmo efeito da carga excedida.
        const encumbrance = {
            overloaded: weightEncumbrance.overloaded || isOverloadedByCondition(conditions),
            immobile: weightEncumbrance.immobile
        };
        system.encumbrance = {
            value: carriedWeight,
            max: carryCapacity,
            overloaded: encumbrance.overloaded,
            immobile: encumbrance.immobile,
            ignored: ignoreEncumbrance
        };
        system.movement.effective = conditionMovement(computeEffectiveMovement(system.movement.rate, encumbrance), conditions);
        const manualDefense = this.asNumber(system.defense?.value);
        // Aparar: bônus de estado na VD enquanto a arma está empunhada (não acumula; vale o maior).
        const wieldedTraits = (this.items?.contents ?? [])
            .filter((item) => item.type === "weapon" && String(item.system?.status ?? "") === "hand")
            .map((item) => normalizeTraits(item.system?.weapon?.traits));
        const parryBonus = computeParryBonus(wieldedTraits);
        const baseDefense = manualDefense > 0 ? this.roundDown(manualDefense) : this.roundDown(12 + reflexo);
        // Dormindo 2º+ e Desprevenido: penalidade situacional na VD (vale a maior).
        const conditionDefense = defensePenalty(conditions);
        const calculatedDefense = baseDefense + parryBonus + conditionDefense;
        system.defense ??= {};
        system.defense.parry = parryBonus;
        system.defense.conditionPenalty = conditionDefense;
        system.defense.calculated = calculatedDefense;
        const resistance = system.resistance ?? {};
        const physicalRes = this.asNumber(resistance.physical);
        const elementalRes = this.asNumber(resistance.elemental);
        const mentalRes = this.asNumber(resistance.mental);
        const deterioratingRes = this.asNumber(resistance.deteriorating);
        system.resistance ??= {};
        system.resistance.physical = this.roundDown(physicalRes);
        system.resistance.elemental = this.roundDown(elementalRes);
        system.resistance.mental = this.roundDown(mentalRes);
        system.resistance.deteriorating = this.roundDown(deterioratingRes);
        // Desprotegido: resistência do tipo escolhido reduzida pelo grau (mínimo 0).
        const exposed = exposedReduction(conditions);
        if (exposed && exposed.type in system.resistance) {
            system.resistance[exposed.type] = Math.max(0, system.resistance[exposed.type] - exposed.value);
        }
        // Resolve linked category-effect items before ability totals are consumed elsewhere.
        const abilityItems = this.items?.filter((item) => item.type === "ability") ?? [];
        const actorRank = String(system.rank?.value ?? "");
        for (const abilityItem of abilityItems) {
            const ability = normalizeAbilityData(abilityItem.system?.ability);
            const resolvedCategories = resolveAbilityCategories(abilityItem, ability);
            const sanitized = sanitizeAbilityData({ ...ability, categories: resolvedCategories }, { actorRank });
            abilityItem.system.ability = sanitized;
            abilityItem.system.cost = calculateAbilityCost(sanitized, { actorRank }).totalCost;
        }
    }
    /** Progressão automática (apenas personagens jogadores). */
    prepareProgression(_system, _rankState) { }
    resolveRankState(system) {
        const rank = this.normalizeRank(system.rank?.value);
        return {
            rank,
            bonus: RANK_BONUS_BY_RANK[rank]
        };
    }
    normalizeRank(value) {
        const rankText = String(value ?? "D").toUpperCase();
        return rankText in RANK_BONUS_BY_RANK ? rankText : "D";
    }
    asNumber(value) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    roundDown(value) {
        return Math.floor(value);
    }
    async rollAttribute(attributeKey) {
        const value = this.asNumber(this.system.attributes?.[attributeKey]?.value);
        const roll = await new Roll("1d20 + @value", { value }).evaluate();
        await roll.toMessage({
            speaker: ChatMessage.getSpeaker({ actor: this }),
            flavor: `${this.name} rolls ${attributeKey}`
        });
        return roll;
    }
    /** Dados de rolagem com o desempate de iniciativa (Atenção, depois PJ antes de PN). */
    getRollData() {
        const data = super.getRollData() ?? {};
        return {
            ...data,
            initiativeTiebreak: computeInitiativeTiebreak(this.system?.attributes?.atencao?.value, this.type === "player"),
            initiativeConditions: conditionRollModifiers(readActorConditions(this), { type: "initiative" }).reduce((sum, entry) => sum + entry.value, 0)
        };
    }
    /**
     * Teste de Atributo (Reflexo, Vigor, Determinação) com diálogo de modificadores.
     * A Iniciativa é rolada pelo rastreador de combate quando há um combate ativo.
     */
    async rollDerived(derivedKey, options = {}) {
        const derivedLabelKey = DERIVED_LABEL_BY_KEY.get(derivedKey);
        const derivedLabel = derivedLabelKey ? game.i18n.localize(derivedLabelKey) : derivedKey;
        if (derivedKey === "iniciativa" && game.combat) {
            await this.rollInitiative({ createCombatants: true });
            return null;
        }
        const value = this.asNumber(this.system.derived?.[derivedKey]);
        // Incapacitado: falha automática em testes de Reflexo.
        if (autoFailsDerivedTest(this, derivedKey)) {
            await postNotice(this, {
                title: derivedLabel,
                description: game.i18n.format("RMRPG.Conditions.AutoFail", { name: this.name, test: derivedLabel })
            });
            return null;
        }
        if (options.skipDialog) {
            const conditionTotal = conditionTotalFor(this, { type: "derived", derivedKey });
            const result = await rollSkillOrDerivedCheck({
                actor: this,
                label: `${derivedLabel}`,
                totalModifier: value + conditionTotal.total,
                dc: options.dc,
                passosDeSucessos: options.passosDeSucessos,
                passosDeFalha: options.passosDeFalha,
                breakdownTags: [`${derivedLabel} ${formatSigned(value)}`, ...conditionTotal.tags]
            });
            return result.roll;
        }
        const modifiers = [
            createModifier({ key: "derived", name: derivedLabel, kind: "attribute", value }),
            ...conditionModifiersFor(this, { type: "derived", derivedKey }),
            createSurgeModifier(this)
        ];
        const result = await runCheckFlow({
            actor: this,
            label: `${derivedLabel}`,
            dialogTitle: game.i18n.format("RMRPG.Dialogs.Roll.Title", { label: derivedLabel }),
            modifiers,
            dc: options.dc ?? null,
            passosDeSucessos: options.passosDeSucessos,
            passosDeFalha: options.passosDeFalha,
            reikiSurge: { triggerModifierKey: REIKI_SURGE_MODIFIER_KEY }
        });
        return result?.roll ?? null;
    }
    async rollSkill(skillLabel, total, options = {}) {
        const totalBonus = this.asNumber(total);
        const result = await rollSkillOrDerivedCheck({
            actor: this,
            label: `${skillLabel}`,
            totalModifier: totalBonus,
            dc: options.dc,
            passosDeSucessos: options.passosDeSucessos,
            passosDeFalha: options.passosDeFalha,
            breakdownTags: [`${skillLabel} ${formatSigned(totalBonus)}`]
        });
        return result.roll;
    }
}
export class RMRPGPlayerActor extends RMRPGGenericActor {
    static getProgressionState(system) {
        const advancements = listAdvancements(system.player?.advancements);
        const state = rankFromEvolutions(advancements.length);
        return {
            advancementCount: advancements.length,
            nextRankAt: state.nextRankAt,
            rank: state.rank,
            bonus: state.bonus,
            reikiDefaultMax: computeReikiMax(state.bonus, 0)
        };
    }
}
export class RMRPGNPCActor extends RMRPGGenericActor {
}
export class RMRPGSummonActor extends RMRPGGenericActor {
}
export class RMRPGActor extends RMRPGGenericActor {
    // (resolveRankState e prepareProgression sobrescrevem as versões genéricas.)
    /** Comandante do Aliado (ator do mundo pelo id salvo em system.summon.commander). */
    get summonCommander() {
        if (this.type !== "summon")
            return null;
        const id = String(this._source?.system?.summon?.commander ?? "");
        if (!id || id === this.id)
            return null;
        try {
            return game.actors?.get?.(id) ?? null;
        }
        catch (_error) {
            return null;
        }
    }
    resolveRankState(system) {
        if (this.type === "summon") {
            const rank = resolveSummonRank(system, readCommander(this.summonCommander));
            return { rank, bonus: RANK_BONUS_BY_RANK[rank] };
        }
        if (this.type !== "player") {
            return super.resolveRankState(system);
        }
        const advancements = listAdvancements(system.player?.advancements);
        const state = rankFromEvolutions(advancements.length);
        return { rank: state.rank, bonus: state.bonus };
    }
    prepareProgression(system, rankState) {
        if (this.type === "npc") {
            preparePnData(system, rankState.bonus, this.activeDayPenalty());
            return;
        }
        if (this.type === "summon") {
            prepareSummonData(system, rankState.rank, readCommander(this.summonCommander));
            return;
        }
        if (this.type !== "player")
            return;
        system.player ??= {};
        const advancements = listAdvancements(system.player.advancements);
        const state = rankFromEvolutions(advancements.length);
        const finalTouch = FINAL_TOUCHES.includes(system.player.finalTouch) ? system.player.finalTouch : "";
        system.player.progression ??= {};
        system.player.progression.advancementCount = advancements.length;
        system.player.progression.nextRankAt = state.nextRankAt;
        system.player.progression.allowances = computeAllowances(advancements, finalTouch);
        system.player.finalTouch = finalTouch;
        // Aumentos de atributo das evoluções (máximo 10).
        const increases = computeAttributeIncreases(advancements);
        for (const key of ATTRIBUTE_KEYS) {
            const base = this.asNumber(system.attributes[key].base);
            system.attributes[key].increase = increases[key];
            system.attributes[key].value = applyAttributeIncrease(base, increases[key]);
        }
        // HP máximo: 20 + 5 por evolução + 10 por evolução com +10 HP + 15 dos Toques Finais + ajuste.
        system.hp ??= {};
        system.hp.bonus = this.asNumber(system.hp.bonus);
        system.hp.max = computePlayerHpMax({ advancements, finalTouch, bonus: system.hp.bonus });
        // Pontos de Criação: 30 + 12 por evolução + ajuste.
        system.player.pc ??= {};
        system.player.pc.bonus = this.asNumber(system.player.pc.bonus);
        system.player.pc.total = computePcTotal(advancements.length, system.player.pc.bonus);
        system.player.protagonismPoints = Number.isFinite(Number(system.player.protagonismPoints))
            ? clampProtagonism(Number(system.player.protagonismPoints))
            : 1;
        // Cargas de Reiki = BR + 1 + ajuste.
        system.player.reiki ??= {};
        system.player.reiki.bonus = this.asNumber(system.player.reiki.bonus);
        // Habilidade ativa com Duração (Dia): −1 carga máxima enquanto ativa (não acumula).
        const dayPenalty = this.activeDayPenalty();
        system.player.reiki.dayPenalty = dayPenalty;
        const reikiMax = Math.max(0, computeReikiMax(rankState.bonus, system.player.reiki.bonus) - dayPenalty);
        let reikiCurrent;
        const rawCurrent = Number(system.player.reiki.current);
        if (Number.isFinite(rawCurrent)) {
            reikiCurrent = Math.max(0, Math.floor(rawCurrent));
        }
        else {
            const legacySlots = system.player.reiki.slots ?? {};
            const legacyCount = Object.values(legacySlots).filter(Boolean).length;
            reikiCurrent = legacyCount > 0 ? legacyCount : reikiMax;
        }
        system.player.reiki.max = reikiMax;
        system.player.reiki.current = Math.min(reikiCurrent, reikiMax);
        system.player.rest ??= {};
        system.player.rest.pausesUsed = Math.max(0, Math.floor(this.asNumber(system.player.rest.pausesUsed)));
    }
    /** PN novo começa com as cargas de reiki cheias (BR + 1). */
    async _preCreate(data, options, user) {
        const allowed = await super._preCreate?.call(this, data, options, user);
        if (allowed === false)
            return false;
        if (this.type === "npc" && data?.system?.player?.reiki?.current === undefined) {
            const rank = this.normalizeRank(data?.system?.rank?.value);
            this.updateSource({ "system.player.reiki.current": computeReikiMax(RANK_BONUS_BY_RANK[rank], 0) });
        }
        return allowed;
    }
    /** Habilidade ativa com Duração (Dia): −1 carga máxima enquanto ativa (não acumula). */
    activeDayPenalty() {
        const activeDurations = (this.items?.contents ?? [])
            .filter((item) => item.type === "ability")
            .map((item) => Number(item.getFlag?.(SYSTEM_ID, ACTIVE_ABILITY_FLAG)?.duration ?? 0));
        return dayDurationReikiPenalty(activeDurations);
    }
}
