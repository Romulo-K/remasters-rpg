import { RANKS } from "../../constants.js";
import { ATTRIBUTE_CONFIG, RESISTANCE_CONFIG } from "./config.js";
import { localize } from "../global-functions/utils.js";
import { applyPlayerContext } from "../player/context.js";
import { applyNpcContext } from "../npc/sheet.js";
import { applySummonContext } from "../summon/sheet.js";
import { applyEffectsContext } from "./effects/context.js";
import { themeClasses } from "../../ui/theme.js";
import { isMobileMode } from "../../ui/mobile.js";
export const buildActorContext = async (sheet, context) => {
    context.system = context.actor.system;
    context.themeClass = themeClasses();
    context.isMobile = isMobileMode();
    context.isPlayer = context.actor.type === "player";
    context.isNPC = context.actor.type === "npc";
    context.isSummon = context.actor.type === "summon";
    context.isCharacter = context.isPlayer || context.isNPC || context.isSummon;
    context.typeLabel = game.i18n.localize(`TYPES.Actor.${context.actor.type}`);
    // Vantagens: PJ e PN. Aliado usa características compradas com PA.
    context.showFeats = context.isPlayer || context.isNPC;
    // Limite de treinamentos: PJ (evoluções) e Aliado (tipo + Especialista). PN: sem limite no livro.
    context.showTrainingAllowance = context.isPlayer || context.isSummon;
    // Rank: PJ pelas evoluções; Aliado pelo comandante; PN escolhido na ficha.
    context.rankEditable = context.isNPC || (context.isSummon && !context.actor.system?.summon?.computed?.commander);
    context.rankOptions = RANKS.map((rank) => ({
        value: rank,
        label: rank
    }));
    context.attributeOptions = ATTRIBUTE_CONFIG.map((attribute) => ({
        value: attribute.key,
        label: localize(attribute.labelKey)
    }));
    context.rankBonus = Number(context.system.rank?.bonus ?? 2);
    context.derivedReflexo = Number(context.system.derived?.reflexo ?? 0);
    context.derivedVigor = Number(context.system.derived?.vigor ?? 0);
    context.derivedDeterminacao = Number(context.system.derived?.determinacao ?? 0);
    context.derivedIniciativa = Number(context.system.derived?.iniciativa ?? 0);
    context.defenseCalculated = Number(context.system.defense?.calculated ?? 12 + context.derivedReflexo);
    context.defenseParry = Number(context.system.defense?.parry ?? 0);
    context.defenseManual = Number(context.system.defense?.value ?? 0);
    context.hasManualDefense = context.defenseManual > 0;
    // Campo editável mostra o valor salvo; no Aliado, Veloz (7) é aplicado por cima, sem ser gravado no campo.
    const storedRate = Number(context.actor._source?.system?.movement?.rate ?? context.system.movement?.rate ?? 5);
    const preparedRate = Number(context.system.movement?.rate ?? storedRate);
    context.movementRate = Number.isFinite(storedRate) ? storedRate : 5;
    context.movementAuto = context.isSummon && preparedRate > context.movementRate ? preparedRate : 0;
    // Movimento efetivo (carga e condições). Antes estes dois valores nunca eram preenchidos.
    const effective = Number(context.system.movement?.effective ?? preparedRate);
    context.movementEffective = Number.isFinite(effective) ? effective : preparedRate;
    context.movementReduced = context.movementEffective < preparedRate;
    const resistance = context.system.resistance ?? {};
    context.resistanceEntries = RESISTANCE_CONFIG.map((entry) => ({
        key: entry.key,
        labelKey: entry.labelKey,
        value: Number(resistance?.[entry.key] ?? 0)
    }));
    const hpValue = Number(context.system.hp?.value ?? 0);
    const hpMax = Math.max(1, Number(context.system.hp?.max ?? 1));
    const hpTemp = Math.max(0, Number(context.system.hp?.temp ?? 0));
    context.hpValue = hpValue;
    context.hpMax = hpMax;
    context.hpTemp = hpTemp;
    context.hpPercent = Math.max(0, Math.min(100, (hpValue / hpMax) * 100));
    context.attributeCards = ATTRIBUTE_CONFIG.map((attribute) => ({
        key: attribute.key,
        labelKey: attribute.labelKey,
        value: Number(context.system.attributes?.[attribute.key]?.value ?? 0)
    }));
    context.skillEntries = [];
    context.reikiCurrent = 0;
    context.reikiMax = 0;
    context.reikiPercent = 0;
    context.protagonismSlots = [];
    context.protagonismPoints = 0;
    context.advancementEntries = [];
    context.hasAdvancements = false;
    context.advancementCount = Number(context.system.player?.progression?.advancementCount ?? 0);
    context.feats = [];
    context.abilityItems = [];
    context.pcTotal = 0;
    context.pcSpent = 0;
    context.pcRemaining = 0;
    context.cdeValue = 0;
    context.castingAttribute = "mente";
    context.castingAttributeLabel = "Mente";
    context.castingAttackMod = 0;
    context.castingAttackModLabel = "+0";
    context.attackItems = [];
    context.actionItems = [];
    context.reactionItems = [];
    context.equipmentCategories = [];
    context.carryCapacity = 0;
    context.carryWeight = 0;
    context.carryPercent = 0;
    applyEffectsContext(context);
    // Partes de personagem (treinamentos, Reiki, ataques, habilidades, inventário) valem para PJ, PN e Aliado.
    if (context.isCharacter)
        applyPlayerContext(sheet, context);
    if (context.isNPC)
        applyNpcContext(sheet, context);
    if (context.isSummon)
        applySummonContext(sheet, context);
    return context;
};
