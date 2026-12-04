import { isCharacterActor } from "../../../actors/kinds.js";
import { ChatMessage, enrichHTML, fromUuid } from "../../../foundry/compat.js";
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
import { ACTIVE_ABILITY_FLAG, CAST_FLAG, SYSTEM_ID } from "../../../constants.js";
import { abilityRestrictionIds, normalizeAbilityData } from "../../../abilities/rules.js";
import { resolveAbilityCategories } from "../../../abilities/category-links.js";
import { DURATION_LEVEL, NOXIOUS_SELF_DAMAGE, resolveAbilityFeatures, resolveCastingTime, resolveReikiPlan, SUBTLE_ATTACK_BONUS } from "../../../rules/ability-rules.js";
import { COVER_PENALTIES } from "../../../rules/attacks.js";
import { postNotice } from "../../../actions/notice.js";
import { applyDamageToActor } from "../rolls/damage-apply.js";
import { autoFailsDerivedTest, conditionModifiersFor, conditionTotalFor, targetConditionModifiers, targetMakesHitsCritical } from "../../../actions/condition-modifiers.js";
import { conditionLabel, setCondition } from "../../../actions/conditions.js";
export { ACTIVE_ABILITY_FLAG, CAST_FLAG };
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
const getAbilityData = (item) => {
    const ability = normalizeAbilityData(item?.system?.ability);
    const categories = resolveAbilityCategories(item, ability);
    return { ability, categories };
};
const getAbilityFeatureState = (item) => {
    const { ability, categories } = getAbilityData(item);
    const features = resolveAbilityFeatures({
        characteristics: ability.characteristics,
        categories: categories.map((entry) => String(entry.category ?? "")),
        tags: collectItemTags(item).map((tag) => String(tag ?? "").trim().toLowerCase())
    });
    return { ...features, hasAttack: features.canAttack };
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
    const { ability } = getAbilityData(item);
    return resolveReikiPlan({
        castingCost: ability.castingCost,
        characteristics: ability.characteristics,
        enhancements: ability.enhancements.map((entry) => String(entry.id ?? ""))
    });
};
const buildAttackModifiers = (actor, config, item) => {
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
    if (item) {
        const { ability } = getAbilityData(item);
        // Habilidade Sutil: bônus de habilidade de +1 no ataque.
        if (ability.enhancements.some((entry) => entry.id === "habilidade-sutil")) {
            modifiers.push(createModifier({
                key: "subtle",
                name: localize("RMRPG.Item.Ability.Enhancement.HabilidadeSutil"),
                kind: "ability",
                value: SUBTLE_ATTACK_BONUS
            }));
        }
        // Ataques de habilidade com Distância contam como ataques à distância (coberturas).
        if (getAbilityFeatureState(item).isRanged) {
            Object.keys(COVER_PENALTIES).forEach((cover) => {
                modifiers.push(createModifier({
                    key: `cover-${cover}`,
                    name: localize(`RMRPG.Attack.Cover.${cover}`),
                    kind: "situational",
                    value: COVER_PENALTIES[cover],
                    checked: false
                }));
            });
        }
    }
    const ranged = item ? getAbilityFeatureState(item).isRanged : false;
    modifiers.push(...conditionModifiersFor(actor, { type: "attack", category: "ability", ranged }));
    modifiers.push(...targetConditionModifiers(ranged ? "ranged" : "melee"));
    modifiers.push(createSurgeModifier(actor));
    return modifiers;
};
const CASTING_TIME_LABEL_KEYS = {
    "1-action": "RMRPG.Item.Ability.CastingTime.OneAction",
    "2-actions": "RMRPG.Item.Ability.CastingTime.TwoActions",
    "3-actions": "RMRPG.Item.Ability.CastingTime.ThreeActions",
    free: "RMRPG.Item.Ability.CastingTime.FreeAction",
    reaction: "RMRPG.Item.Ability.CastingTime.Reaction",
    scene: "RMRPG.Item.Ability.CastingTime.Scene"
};
const DURATION_LABEL_KEYS = {
    1: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationInstant",
    2: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationScene",
    3: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationHours",
    4: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationDay",
    5: "RMRPG.Item.Ability.CharacteristicLevelShort.DurationPermanent"
};
/** Linhas de resumo do cartão de conjuração (tempo, duração, reiki, CDE, condição e restrição). */
const buildCastInfoLines = (actor, item, cde) => {
    const { ability, categories } = getAbilityData(item);
    const enhancementIds = ability.enhancements.map((entry) => String(entry.id ?? ""));
    const features = getAbilityFeatureState(item);
    const casting = resolveCastingTime({
        manual: ability.castingTime,
        characteristics: ability.characteristics,
        categoryActions: categories.map((entry) => Number(entry.castingActions ?? 0)),
        restrictionIds: abilityRestrictionIds(ability),
        enhancements: enhancementIds
    });
    const plan = resolveCastReikiPlan(item);
    const lines = [];
    lines.push({ label: localize("RMRPG.Item.Ability.CastingTime.Title"), value: localize(CASTING_TIME_LABEL_KEYS[casting.id] ?? casting.id) });
    lines.push({ label: localize("RMRPG.Item.Ability.Characteristic.Duracao"), value: localize(DURATION_LABEL_KEYS[features.duration] ?? "-") });
    const reikiParts = [];
    if (plan.charges > 0)
        reikiParts.push(localize("RMRPG.Item.Ability.ReikiPlan.Charge"));
    if (plan.checks > 0)
        reikiParts.push(localize("RMRPG.Item.Ability.ReikiPlan.Checks", { count: plan.checks, dc: plan.lossThreshold }));
    if (reikiParts.length)
        lines.push({ label: localize("RMRPG.Item.Ability.ReikiPlan.Title"), value: reikiParts.join(" + ") });
    if (features.hasSecondary)
        lines.push({ label: "CDE", value: String(cde) });
    for (const entry of categories) {
        if (String(entry.category) !== "condicao")
            continue;
        const name = entry.condition ? localize(`RMRPG.Conditions.Names.${entry.condition}`) : "?";
        const detail = entry.conditionDetail ? ` (${entry.conditionDetail})` : "";
        lines.push({ label: localize("RMRPG.Item.Ability.Category.Condicao"), value: `${name} ${Number(entry.grade ?? 1)}º${detail}` });
    }
    for (const id of abilityRestrictionIds(ability)) {
        if (id === "custom")
            continue;
        lines.push({
            label: localize("RMRPG.Item.Ability.Restrictions.Title"),
            value: `${localize(`RMRPG.Item.Ability.Restrictions.List.${id}.Name`)} — ${localize(`RMRPG.Item.Ability.Restrictions.List.${id}.Desc`)}`
        });
    }
    if (features.duration === DURATION_LEVEL.hours) {
        lines.push({ label: localize("RMRPG.Item.Ability.Active.Reminder"), value: localize("RMRPG.Item.Ability.Active.HoursReminder") });
    }
    return lines;
};
const buildCastChatContent = async (actor, item) => {
    const features = getAbilityFeatureState(item);
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const tags = collectItemTags(item).map((tag) => String(tag ?? "").trim().toUpperCase()).filter(Boolean);
    const description = await enrichHTML(String(item.system?.description ?? ""));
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
    const infoLines = buildCastInfoLines(actor, item, secondaryDc);
    return renderChatCard("cast", {
        ...getChatMeta(actor),
        infoLines,
        hasInfo: infoLines.length > 0,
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
    const modifiers = buildAttackModifiers(actor, config, item);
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
        upgradeSuccessToCritical: targetMakesHitsCritical(),
        reikiSurge: {
            triggerModifierKey: REIKI_SURGE_MODIFIER_KEY
        }
    });
};
const tokenDisposition = (actor) => {
    const token = actor?.token ?? actor?.getActiveTokens?.()[0]?.document ?? null;
    const value = Number(token?.disposition ?? actor?.prototypeToken?.disposition ?? 0);
    return Number.isFinite(value) ? value : 0;
};
/** Falhou no teste contra a CDE: aplica as condições da categoria Condição (via Mestre se preciso). */
const applyAbilityConditions = async (target, entries) => {
    const applied = [];
    for (const entry of entries) {
        if (!entry.condition)
            continue;
        await setCondition(target, entry.condition, { grade: Number(entry.grade ?? 1), detail: String(entry.conditionDetail ?? "") });
        applied.push(conditionLabel(entry.condition, Number(entry.grade ?? 1), String(entry.conditionDetail ?? "")));
    }
    if (!applied.length)
        return;
    await postNotice(target, {
        title: localize("RMRPG.Item.Ability.ConditionInflicted.Title"),
        description: localize("RMRPG.Item.Ability.ConditionInflicted.Body", { name: target.name, conditions: applied.join(", ") })
    });
};
const rollAbilitySecondaryForSelectedTargets = async (caster, item, castMessage) => {
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const features = getAbilityFeatureState(item);
    if (!features.hasSecondary)
        return;
    const targets = collectSecondaryRollTargets();
    if (!targets.length) {
        ui.notifications.error(localize("RMRPG.Errors.SelectOneOrMoreTargets"));
        return;
    }
    const { ability, categories } = getAbilityData(item);
    const careful = ability.enhancements.some((entry) => entry.id === "conjuracao-cuidadosa");
    const casterDisposition = tokenDisposition(caster);
    const conditionEntries = categories.filter((entry) => String(entry.category) === "condicao");
    const secondaryKey = resolveSecondaryAttribute(config);
    const secondaryLabel = resolveSecondaryLabel(secondaryKey);
    const dc = resolveSecondaryDc(caster, config);
    const label = localize("RMRPG.Actor.Abilities.CastRoll.SecondaryButton", {
        attribute: secondaryLabel,
        dc
    });
    const saves = [];
    for (const token of targets) {
        const actor = token?.actor;
        if (!actor)
            continue;
        const value = Math.floor(Number(actor.system?.derived?.[secondaryKey] ?? 0));
        // Incapacitado falha automaticamente em Reflexo.
        if (autoFailsDerivedTest(actor, secondaryKey)) {
            await postNotice(actor, {
                title: label,
                description: localize("RMRPG.Conditions.AutoFail", { name: actor.name, test: secondaryLabel })
            });
            saves.push({ uuid: String(actor.uuid ?? ""), name: String(actor.name ?? ""), outcome: "failure" });
            await applyAbilityConditions(actor, conditionEntries);
            continue;
        }
        const conditionTotal = conditionTotalFor(actor, { type: "derived", derivedKey: secondaryKey });
        // Conjuração Cuidadosa: aliados melhoram o resultado em um passo.
        const isAlly = careful && casterDisposition !== 0 && Number(token?.document?.disposition ?? 0) === casterDisposition;
        const tags = [`${secondaryLabel} ${formatSigned(value)}`, ...conditionTotal.tags];
        if (isAlly)
            tags.push(localize("RMRPG.Item.Ability.Tags.Cuidadosa"));
        const result = await rollSkillOrDerivedCheck({
            actor,
            label,
            totalModifier: value + conditionTotal.total,
            dc,
            passosDeSucessos: isAlly ? 1 : 0,
            breakdownTags: tags
        });
        const outcome = String(result?.outcome ?? "");
        saves.push({ uuid: String(actor.uuid ?? ""), name: String(actor.name ?? ""), outcome });
        const failed = outcome === "failure" || outcome === "critical-failure";
        if (failed && conditionEntries.length)
            await applyAbilityConditions(actor, conditionEntries);
    }
    if (castMessage?.isOwner) {
        try {
            await castMessage.setFlag(SYSTEM_ID, CAST_FLAG, { ...(castMessage.getFlag(SYSTEM_ID, CAST_FLAG) ?? {}), saves });
        }
        catch (error) {
            console.warn(`${SYSTEM_ID} | Não foi possível salvar os testes no cartão`, error);
        }
    }
};
const rollAbilityDamage = async (actor, item, castMessage) => {
    const features = getAbilityFeatureState(item);
    if (!features.hasDestruction)
        return;
    const config = normalizeAbilityConfig(item.system?.abilityConfig);
    const formula = resolveDamageFallbackFormula(actor, item, config);
    const { ability } = getAbilityData(item);
    await rollDamageWithDialog({
        actor,
        item,
        fallbackFormula: formula,
        itemName: String(item?.name ?? ""),
        sourceLabel: String(item?.name ?? localize("RMRPG.Actor.Abilities.CastRoll.RollDamage")),
        criticalMultiplier: 1,
        areaSave: features.hasArea && castMessage
            ? {
                messageId: String(castMessage.id ?? ""),
                destructive: ability.enhancements.some((entry) => entry.id === "conjuracao-destrutiva")
            }
            : null
    });
};
export const setupAbilityCastChatInteractions = () => {
    registerChatMessageHook("rmrpg-cast-chat-actions", async (chatItem, html) => {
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
                        await rollAbilitySecondaryForSelectedTargets(actor, item, chatItem);
                    });
                },
                "cast-roll-damage": async (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    await withSource(async (actor, item) => {
                        await rollAbilityDamage(actor, item, chatItem);
                    });
                }
            });
        });
    });
};
export const sendCastAbilityToChat = async (sheet, item) => {
    const actor = sheet?.actor;
    if (!actor || !item || item.type !== "ability")
        return;
    const plan = resolveCastReikiPlan(item);
    // Conjurar exige pelo menos uma carga de reiki (livro, Conjurando uma Habilidade).
    if (isCharacterActor(actor)) {
        const charges = Math.floor(Number(actor.system?.player?.reiki?.current ?? 0));
        if (charges < 1 && plan.reason !== "free") {
            ui.notifications?.warn(localize("RMRPG.Errors.NoReikiToCast"));
            return;
        }
    }
    const content = await buildCastChatContent(actor, item);
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content,
        flags: { [SYSTEM_ID]: { [CAST_FLAG]: { actorUuid: String(actor.uuid ?? ""), itemId: String(item.id ?? ""), saves: [] } } }
    });
    // Custo em cargas: consome sem checagem.
    if (plan.charges > 0 && isCharacterActor(actor)) {
        const current = Math.max(0, Math.floor(Number(actor.system?.player?.reiki?.current ?? 0)));
        const next = Math.max(0, current - plan.charges);
        await actor.update({ "system.player.reiki.current": next });
        await postNotice(actor, {
            title: localize("RMRPG.Item.Ability.ReikiPlan.Title"),
            description: localize(plan.reason === "duration" ? "RMRPG.Item.Ability.ReikiPlan.ChargeSpentDuration" : "RMRPG.Item.Ability.ReikiPlan.ChargeSpent", {
                current,
                next
            })
        });
    }
    for (let checkIndex = 0; checkIndex < plan.checks; checkIndex += 1) {
        await rollReikiSurge({ actor }, { lossThreshold: plan.lossThreshold });
    }
    const { ability } = getAbilityData(item);
    // Nociva: o conjurador sofre 10 de dano sem tipo.
    if (abilityRestrictionIds(ability).includes("nociva")) {
        await applyDamageToActor(actor, {
            targetUuid: String(actor.uuid ?? ""),
            sourceActorUuid: String(actor.uuid ?? ""),
            sourceLabel: `${item.name} — ${localize("RMRPG.Item.Ability.Restrictions.List.nociva.Name")}`,
            parts: [{ type: "none", amount: NOXIOUS_SELF_DAMAGE }],
            multiplier: 1,
            piercing: 0,
            soak: false
        });
    }
    // Duração Cena ou maior: a habilidade fica ativa até ser encerrada.
    const features = getAbilityFeatureState(item);
    if (features.sustained) {
        await item.setFlag(SYSTEM_ID, ACTIVE_ABILITY_FLAG, { duration: features.duration, since: Number(game.time?.worldTime ?? 0) });
    }
};
/** Encerra uma habilidade ativa (ação livre). */
export const endActiveAbility = async (item) => {
    if (!item?.getFlag?.(SYSTEM_ID, ACTIVE_ABILITY_FLAG))
        return;
    await item.unsetFlag(SYSTEM_ID, ACTIVE_ABILITY_FLAG);
    const actor = item.parent;
    if (actor) {
        await postNotice(actor, {
            title: localize("RMRPG.Item.Ability.Active.Ended"),
            description: localize("RMRPG.Item.Ability.Active.EndedBody", { name: item.name })
        });
    }
};
