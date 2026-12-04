import { DERIVED_CONFIG } from "../../actor/config.js";
import { normalizeAbilityConfig } from "../../../abilities/normalizers.js";
import { getAttributeLabel } from "../../actor/helpers.js";
import { formatSigned, localize } from "../../global-functions/utils.js";
import { collectItemTags } from "../item-summary.js";
import { rollDamageWithDialog } from "../rolls/damage.js";
import { rollSkillOrDerivedCheck } from "../rolls/check.js";
import { runCheckFlow } from "../rolls/flow.js";
import { createModifier, createSurgeModifier, REIKI_SURGE_MODIFIER_KEY } from "../rolls/modifiers.js";
import { rollReikiSurge } from "../rolls/reiki.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";
import { bindChatCardActions, registerChatMessageHook } from "../../../ui/chat/hooks.js";
const DESTRUCTION_DIE_BY_LEVEL = {
    1: "",
    2: "d4",
    3: "d6",
    4: "d8",
    5: "d10",
    6: "d12"
};
const ATTRIBUTE_KEYS = new Set(["corpo", "coordenacao", "agilidade", "atencao", "mente", "carisma"]);
const DERIVED_KEYS = new Set(DERIVED_CONFIG.map((entry) => entry.key).filter((key) => key !== "iniciativa"));
const DERIVED_LABEL_BY_KEY = new Map(DERIVED_CONFIG.filter((entry) => entry.key !== "iniciativa").map((entry) => [entry.key, entry.labelKey]));
const safeFromUuid = async (uuid) => {
    if (!uuid)
        return null;
    try {
        return await fromUuid(uuid);
    }
    catch (_error) {
        return null;
    }
};
const resolveCastSourceFromCard = async (root) => {
    const actorId = String(root.getAttribute("data-actor-id") ?? "").trim();
    const itemId = String(root.getAttribute("data-item-id") ?? "").trim();
    const actorUuid = String(root.getAttribute("data-actor-uuid") ?? "").trim();
    const itemUuid = String(root.getAttribute("data-item-uuid") ?? "").trim();
    let actor = actorId ? game.actors?.get(actorId) : null;
    if (!actor && actorUuid) {
        const actorDoc = await safeFromUuid(actorUuid);
        actor = actorDoc?.documentName === "Actor" ? actorDoc : actorDoc?.actor ?? null;
    }
    let item = itemId && actor ? actor.items?.get(itemId) : null;
    if (!item && itemUuid) {
        const itemDoc = await safeFromUuid(itemUuid);
        item = itemDoc?.documentName === "Item" ? itemDoc : itemDoc?.item ?? null;
    }
    if (!actor && item?.parent?.documentName === "Actor") {
        actor = item.parent;
    }
    if (!item && itemId && actor) {
        item = actor.items?.get(itemId) ?? null;
    }
    return { actor, item };
};
const getAbilityFeatureState = (item) => {
    const characteristics = Array.isArray(item?.system?.ability?.characteristics) ? item.system.ability.characteristics : [];
    const hasCharacteristic = (id) => characteristics.some((entry) => String(entry?.id ?? "") === id);
    const tagSet = new Set(collectItemTags(item).map((tag) => String(tag ?? "").trim().toLowerCase()).filter(Boolean));
    const hasDestruction = hasCharacteristic("destruicao") || tagSet.has("destruicao");
    const hasArea = hasCharacteristic("area") || tagSet.has("area");
    const hasCondition = hasCharacteristic("condicao") || tagSet.has("condicao");
    const hasAttack = hasDestruction || tagSet.has("ataque");
    return {
        hasDestruction,
        hasArea,
        hasCondition,
        hasAttack,
        canAttack: hasAttack && !hasArea,
        hasSecondary: hasArea || hasCondition
    };
};
const resolveCastingAttribute = (actor, config) => {
    const actorCasting = String(actor?.system?.player?.casting?.attribute ?? "mente");
    const fallbackAttribute = ATTRIBUTE_KEYS.has(actorCasting) ? actorCasting : "mente";
    const overrideAttribute = String(config.attack.attribute ?? "default");
    const useOverride = config.attack.useOverride && overrideAttribute !== "default" && ATTRIBUTE_KEYS.has(overrideAttribute);
    return useOverride ? overrideAttribute : fallbackAttribute;
};
const resolveCde = (actor) => {
    const castingAttribute = String(actor?.system?.player?.casting?.attribute ?? "mente");
    const safeAttribute = ATTRIBUTE_KEYS.has(castingAttribute) ? castingAttribute : "mente";
    const castingValue = Math.floor(Number(actor?.system?.attributes?.[safeAttribute]?.value ?? 0));
    const rankBonus = Math.floor(Number(actor?.system?.rank?.bonus ?? 0));
    return Math.floor(12 + castingValue + rankBonus);
};
const resolveSecondaryAttribute = (config) => {
    const key = String(config.secondary.attribute ?? "vigor");
    if (DERIVED_KEYS.has(key))
        return key;
    return "vigor";
};
const resolveSecondaryDc = (actor, config) => {
    if (config.secondary.manualDcEnabled) {
        return Math.floor(Number(config.secondary.manualDc ?? 10));
    }
    return resolveCde(actor);
};
const resolveSecondaryLabel = (key) => {
    const labelKey = DERIVED_LABEL_BY_KEY.get(key);
    return labelKey ? localize(labelKey) : key;
};
const collectSecondaryRollTargets = () => {
    const controlled = Array.from(canvas?.tokens?.controlled ?? []);
    const targets = Array.from(game.user?.targets ?? []);
    const merged = [...controlled, ...targets];
    const selected = [];
    const seen = new Set();
    for (const token of merged) {
        const tokenId = String(token?.id ?? "");
        if (!tokenId || seen.has(tokenId))
            continue;
        if (!token?.actor)
            continue;
        seen.add(tokenId);
        selected.push(token);
    }
    return selected;
};
const resolveDestructionBaseFormula = (actor, item) => {
    const characteristics = Array.isArray(item?.system?.ability?.characteristics) ? item.system.ability.characteristics : [];
    const destruction = characteristics.find((entry) => String(entry?.id ?? "") === "destruicao");
    if (!destruction)
        return "";
    const level = Math.floor(Number(destruction.level ?? 1));
    const die = DESTRUCTION_DIE_BY_LEVEL[level] ?? "";
    if (!die)
        return "";
    const rankBonus = Math.floor(Number(actor?.system?.rank?.bonus ?? 0));
    const diceCount = Math.max(1, rankBonus - 1);
    return `${diceCount}${die}`;
};
const resolveDamageFallbackFormula = (actor, item, config) => {
    if (config.damage.useOverride && config.damage.formula) {
        return config.damage.formula;
    }
    const destructionFormula = resolveDestructionBaseFormula(actor, item);
    return destructionFormula || "0";
};
const resolveCastReikiPlan = (item) => {
    const castingCost = String(item?.system?.ability?.castingCost ?? "default");
    const enhancements = Array.isArray(item?.system?.ability?.enhancements) ? item.system.ability.enhancements : [];
    const hasEnhancement = (id) => enhancements.some((entry) => String(entry?.id ?? "") === id);
    let checks = 1;
    if (castingCost === "free") {
        checks = 0;
    }
    else if (castingCost === "enhanced-check") {
        checks = 2;
    }
    if (hasEnhancement("conjuracao-destrutiva")) {
        checks += 1;
    }
    const reikiDcReduction = hasEnhancement("dado-reiki-aprimorado") ? 1 : 0;
    const lossThreshold = Math.max(1, 3 - reikiDcReduction);
    return {
        checks: Math.max(0, Math.floor(checks)),
        lossThreshold
    };
};
const buildAttackModifiers = (actor, config) => {
    const modifiers = [];
    const attributeKey = resolveCastingAttribute(actor, config);
    const attributeValue = Math.floor(Number(actor?.system?.attributes?.[attributeKey]?.value ?? 0));
    const rankBonus = Math.floor(Number(actor?.system?.rank?.bonus ?? 0));
    const manualBonus = Math.floor(Number(config.attack.manualBonus ?? 0));
    modifiers.push(createModifier({
        key: "attribute",
        name: getAttributeLabel(attributeKey),
        kind: "attribute",
        value: attributeValue
    }));
    modifiers.push(createModifier({
        key: "rank-bonus",
        name: localize("RMRPG.Actor.RankBonus"),
        kind: "rank",
        value: rankBonus
    }));
    if (manualBonus !== 0) {
        modifiers.push(createModifier({
            key: "manual-bonus",
            name: localize("RMRPG.Item.Ability.AdditionalSettings.Attack.ManualBonus"),
            kind: "untyped",
            value: manualBonus
        }));
    }
    config.attack.bonuses.forEach((entry, index) => {
        if (!entry.label && entry.value === 0)
            return;
        modifiers.push(createModifier({
            key: `ability-attack-bonus-${index}`,
            name: entry.label || localize("RMRPG.Dialogs.Roll.BonusFallback", { index: index + 1 }),
            kind: "untyped",
            value: Number(entry.value ?? 0),
            checked: Number(entry.value ?? 0) !== 0
        }));
    });
    modifiers.push(createSurgeModifier(actor));
    return modifiers;
};
const buildCastChatContent = async (actor, item) => {
    const features = getAbilityFeatureState(item);
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const tags = collectItemTags(item).map((tag) => String(tag ?? "").trim().toUpperCase()).filter(Boolean);
    const description = await TextEditor.enrichHTML(String(item.system?.description ?? ""), { async: true });
    const secondaryAttribute = resolveSecondaryAttribute(config);
    const secondaryLabel = resolveSecondaryLabel(secondaryAttribute);
    const secondaryDc = resolveSecondaryDc(actor, config);
    const secondaryButtonLabel = localize("RMRPG.Actor.Abilities.CastRoll.SecondaryButton", {
        attribute: secondaryLabel,
        dc: secondaryDc
    });
    const actions = [];
    if (features.canAttack) {
        actions.push({
            action: "cast-roll-attack",
            label: localize("RMRPG.Actor.Abilities.CastRoll.RollAttack")
        });
    }
    if (features.hasSecondary) {
        actions.push({
            action: "cast-roll-secondary",
            label: secondaryButtonLabel
        });
    }
    if (features.hasDestruction) {
        actions.push({
            action: "cast-roll-damage",
            label: localize("RMRPG.Actor.Abilities.CastRoll.RollDamage")
        });
    }
    return renderChatCard("cast", {
        ...getChatMeta(actor),
        actorId: String(actor?.id ?? ""),
        itemId: String(item?.id ?? ""),
        actorUuid: String(actor?.uuid ?? ""),
        itemUuid: String(item?.uuid ?? ""),
        itemName: String(item?.name ?? "-"),
        tags,
        hasTags: tags.length > 0,
        emptyTagLabel: "-",
        description,
        actions,
        hasActions: actions.length > 0,
        emptyActionLabel: localize("RMRPG.Actor.Abilities.CastRoll.NoActions")
    });
};
const rollAbilityAttack = async (actor, item) => {
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const features = getAbilityFeatureState(item);
    if (!features.canAttack)
        return;
    const modifiers = buildAttackModifiers(actor, config);
    const title = localize("RMRPG.Dialogs.Roll.Title", {
        label: String(item?.name ?? localize("RMRPG.Actor.Abilities.CastRoll.RollAttack"))
    });
    const damageFormula = resolveDamageFallbackFormula(actor, item, config);
    const damageButton = features.hasDestruction
        ? {
            formula: damageFormula,
            itemName: String(item?.name ?? ""),
            itemId: String(item?.id ?? "")
        }
        : null;
    await runCheckFlow({
        actor,
        label: String(item?.name ?? localize("RMRPG.Actor.Abilities.CastRoll.RollAttack")),
        dialogTitle: title,
        modifiers,
        useTargetDc: true,
        damageButton,
        // Ataques de habilidade não sofrem nem contam para o P.R.A.
        attack: { category: "ability", itemId: String(item?.id ?? "") },
        reikiSurge: {
            triggerModifierKey: REIKI_SURGE_MODIFIER_KEY
        }
    });
};
const rollAbilitySecondaryForSelectedTargets = async (caster, item) => {
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const features = getAbilityFeatureState(item);
    if (!features.hasSecondary)
        return;
    const targets = collectSecondaryRollTargets();
    if (!targets.length) {
        ui.notifications.error(localize("RMRPG.Errors.SelectOneOrMoreTargets"));
        return;
    }
    const secondaryKey = resolveSecondaryAttribute(config);
    const secondaryLabel = resolveSecondaryLabel(secondaryKey);
    const dc = resolveSecondaryDc(caster, config);
    const label = localize("RMRPG.Actor.Abilities.CastRoll.SecondaryButton", {
        attribute: secondaryLabel,
        dc
    });
    for (const token of targets) {
        const actor = token?.actor;
        if (!actor)
            continue;
        const value = Math.floor(Number(actor.system?.derived?.[secondaryKey] ?? 0));
        await rollSkillOrDerivedCheck({
            actor,
            label,
            totalModifier: value,
            dc,
            breakdownTags: [`${secondaryLabel} ${formatSigned(value)}`]
        });
    }
};
const rollAbilityDamage = async (actor, item) => {
    const features = getAbilityFeatureState(item);
    if (!features.hasDestruction)
        return;
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const formula = resolveDamageFallbackFormula(actor, item, config);
    await rollDamageWithDialog({
        actor,
        item,
        fallbackFormula: formula,
        itemName: String(item?.name ?? ""),
        sourceLabel: String(item?.name ?? localize("RMRPG.Actor.Abilities.CastRoll.RollDamage")),
        criticalMultiplier: 1
    });
};
export const setupAbilityCastChatInteractions = () => {
    registerChatMessageHook("rmrpg-cast-chat-actions", async (_chatItem, html) => {
        const cards = html.find(".rmrpg-cast-card");
        if (!cards.length)
            return;
        cards.each((_index, element) => {
            const root = element;
            const withSource = async (callback) => {
                const source = await resolveCastSourceFromCard(root);
                if (!source.actor || !source.item || source.item.type !== "ability") {
                    ui.notifications.warn(localize("RMRPG.Errors.CastSourceNotFound"));
                    return;
                }
                await callback(source.actor, source.item);
            };
            bindChatCardActions(root, {
                "cast-roll-attack": async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await withSource(async (actor, item) => {
                        await rollAbilityAttack(actor, item);
                    });
                },
                "cast-roll-secondary": async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await withSource(async (actor, item) => {
                        await rollAbilitySecondaryForSelectedTargets(actor, item);
                    });
                },
                "cast-roll-damage": async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await withSource(async (actor, item) => {
                        await rollAbilityDamage(actor, item);
                    });
                }
            });
        });
    });
};
export const sendCastAbilityToChat = async (sheet, item) => {
    if (!sheet?.actor || !item || item.type !== "ability")
        return;
    // Conjurar exige pelo menos uma carga de reiki (livro, Cap. 3 e ação Conjurar).
    if (sheet.actor.type === "player") {
        const charges = Math.floor(Number(sheet.actor.system?.player?.reiki?.current ?? 0));
        if (charges < 1) {
            ui.notifications?.warn(localize("RMRPG.Errors.NoReikiToCast"));
            return;
        }
    }
    const content = await buildCastChatContent(sheet.actor, item);
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sheet.actor }),
        content
    });
    const reikiPlan = resolveCastReikiPlan(item);
    for (let checkIndex = 0; checkIndex < reikiPlan.checks; checkIndex += 1) {
        await rollReikiSurge({ actor: sheet.actor }, {
            lossThreshold: reikiPlan.lossThreshold
        });
    }
};
