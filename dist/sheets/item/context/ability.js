import { clampInteger } from "../../global-functions/utils.js";
import { normalizeAbilityConfig } from "../../../abilities/normalizers.js";
import { buildAbilityOptions, calculateAbilityCost, collectAbilityModifiers, describeEnhancement, describeCharacteristicLimits, getCategoryLabel, getCategoryTag, getCategoryTooltip, getCharacteristicLevelChoices, isOverRankingCharacteristicLevel, listCategoryTags, normalizeAbilityData } from "../../../abilities/rules.js";
import { resolveAbilityCategories } from "../../../abilities/category-links.js";
import { abilityRestrictionIds, restrictionAdvancesFor } from "../../../abilities/rules.js";
import { SYSTEM_ID } from "../../../constants.js";
import { RANK_BONUS_BY_RANK } from "../../../constants.js";
import { DERIVED_CONFIG } from "../../actor/config.js";
import { conditionGradeRank, CUSTOM_RESTRICTION, enhancementIssues, enhancementSlots, isBelowRank, MANIFESTATION_LEVELS, manifestationCost, resolveAbilityFeatures, resolveCastingTime, resolveReikiPlan, RESTRICTIONS, SPECIALIST_CASTER_FEAT } from "../../../rules/ability-rules.js";
const describeReikiPlan = (plan, localize) => {
    if (plan.reason === "free")
        return localize("RMRPG.Item.Ability.ReikiPlan.Free");
    const parts = [];
    if (plan.charges > 0) {
        parts.push(localize(plan.reason === "duration" ? "RMRPG.Item.Ability.ReikiPlan.ChargeDuration" : "RMRPG.Item.Ability.ReikiPlan.Charge"));
    }
    if (plan.checks > 0) {
        parts.push(game.i18n.format("RMRPG.Item.Ability.ReikiPlan.Checks", { count: plan.checks, dc: plan.lossThreshold }));
    }
    return parts.join(" + ");
};
const DESTRUCTION_DIE_BY_LEVEL = {
    1: "",
    2: "d4",
    3: "d6",
    4: "d8",
    5: "d10",
    6: "d12"
};
export const applyAbilityItemContext = (context, item) => {
    if (!context.isAbility)
        return;
    const localize = (key) => game.i18n.localize(key);
    const abilityOptions = buildAbilityOptions(localize);
    const ability = normalizeAbilityData(context.system?.ability);
    const resolvedCategories = resolveAbilityCategories(item, ability);
    const resolvedAbility = {
        ...ability,
        categories: resolvedCategories
    };
    const modifiers = collectAbilityModifiers(ability.enhancements);
    const actorRank = item.parent?.documentName === "Actor" ? String(item.parent.system?.rank?.value ?? "") : null;
    const costInfo = calculateAbilityCost(resolvedAbility, { actorRank });
    const characteristicLabels = new Map(abilityOptions.characteristics.map((entry) => [entry.value, entry.label]));
    const pcLabel = localize("RMRPG.Item.Ability.TotalCostShort");
    const rankLabel = localize("RMRPG.Actor.Rank");
    const damageTypeOptions = [
        { value: "physical", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Physical") },
        { value: "elemental", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Elemental") },
        { value: "mental", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Mental") },
        { value: "deteriorating", label: game.i18n.localize("RMRPG.Item.Weapon.DamageType.Deteriorating") }
    ];
    const areaTypeOptions = [
        { value: "emanacao", label: game.i18n.localize("RMRPG.Item.Ability.AreaType.Emanacao") },
        { value: "feixe", label: game.i18n.localize("RMRPG.Item.Ability.AreaType.Feixe") },
        { value: "explosao", label: game.i18n.localize("RMRPG.Item.Ability.AreaType.Explosao") },
        { value: "line", label: game.i18n.localize("RMRPG.Item.Ability.AreaType.Line") }
    ];
    const normalizedActorRank = String(actorRank ?? "").toUpperCase();
    const rankBonusFromActor = Number(item.parent?.system?.rank?.bonus ?? NaN);
    const rankBonus = Number.isFinite(rankBonusFromActor)
        ? rankBonusFromActor
        : (RANK_BONUS_BY_RANK[normalizedActorRank] ?? RANK_BONUS_BY_RANK.D);
    const destructionDiceCount = Math.max(1, rankBonus - 1);
    const categories = resolvedCategories.map((entry) => {
        const categoryLabel = getCategoryLabel(entry.category, localize);
        return {
            ...entry,
            name: entry.name || categoryLabel,
            img: entry.img || "icons/svg/book.svg",
            cost: Number(entry.cost ?? 0),
            categoryLabel,
            tooltip: getCategoryTooltip(entry.category, localize),
            isCondition: entry.category === "condicao",
            conditionLabel: entry.category === "condicao"
                ? `${entry.condition ? localize(`RMRPG.Conditions.Names.${entry.condition}`) : "?"} ${Number(entry.grade ?? 1)}º${entry.conditionDetail ? ` (${entry.conditionDetail})` : ""}`
                : "",
            overRanking: entry.category === "condicao" && isBelowRank(actorRank, conditionGradeRank(entry.grade))
        };
    });
    const characteristics = ability.characteristics.map((entry, index) => {
        const limits = describeCharacteristicLimits(entry.id, modifiers, { actorRank });
        const levelChoices = getCharacteristicLevelChoices(entry.id, localize);
        const level = clampInteger(Number(entry.level ?? limits.min), limits.min, limits.max);
        const restrictionAdvances = restrictionAdvancesFor(ability, index);
        const isRestrictionTarget = restrictionAdvances > 0 || ability.restrictions.advancesTarget === index;
        const effectiveLevel = clampInteger(level + restrictionAdvances, limits.min, limits.max);
        const selectedBaseChoice = levelChoices.find((choice) => Number(choice.level) === level) ?? null;
        const selectedEffectiveChoice = levelChoices.find((choice) => Number(choice.level) === effectiveLevel) ?? selectedBaseChoice;
        const fallbackOptions = [{ value: String(level), label: String(level) }];
        const levelOptions = levelChoices.length > 0
            ? levelChoices.map((choice) => ({
                value: choice.value,
                label: choice.label
            }))
            : fallbackOptions;
        const selectedLevelCostLabel = selectedBaseChoice ? `${selectedBaseChoice.cost} ${pcLabel}` : `0 ${pcLabel}`;
        const selectedLevelOriginalCostLabel = selectedEffectiveChoice
            ? `${selectedEffectiveChoice.cost} ${pcLabel}`
            : selectedLevelCostLabel;
        const showCostDiscount = isRestrictionTarget &&
            selectedBaseChoice !== null &&
            selectedEffectiveChoice !== null &&
            Number(selectedEffectiveChoice.cost ?? 0) > Number(selectedBaseChoice.cost ?? 0);
        const selectedLevelRankLabelBase = selectedEffectiveChoice?.minRank ? `${rankLabel} ${selectedEffectiveChoice.minRank}` : "-";
        const destructionDie = entry.id === "destruicao" ? DESTRUCTION_DIE_BY_LEVEL[effectiveLevel] ?? "" : "";
        const destructionPreviewLabel = destructionDie ? `${destructionDiceCount}${destructionDie}` : null;
        const selectedLevelRankLabel = entry.id === "destruicao" && destructionPreviewLabel
            ? `${selectedLevelRankLabelBase} | ${destructionPreviewLabel}`
            : selectedLevelRankLabelBase;
        const overRanking = selectedBaseChoice ? isOverRankingCharacteristicLevel(entry.id, level, actorRank) : false;
        const showDamageType = entry.id === "destruicao";
        const showAreaType = entry.id === "area";
        return {
            ...entry,
            level,
            min: limits.min,
            max: limits.max,
            useLevelSelect: true,
            levelOptions,
            showTypeSelect: showDamageType || showAreaType,
            typeField: showDamageType ? "damageType" : showAreaType ? "areaType" : "",
            typeValue: showDamageType
                ? String(entry.damageType ?? "physical")
                : showAreaType
                    ? String(entry.areaType ?? "emanacao")
                    : "",
            typeOptions: showDamageType ? damageTypeOptions : showAreaType ? areaTypeOptions : [],
            isRestrictionTarget,
            effectiveLevel,
            effectiveLevelLabel: selectedEffectiveChoice?.label ?? String(effectiveLevel),
            selectedLevelCostLabel,
            selectedLevelOriginalCostLabel,
            showCostDiscount,
            selectedLevelRankLabel,
            overRanking
        };
    });
    const tagNames = new Set((context.tagEntries ?? [])
        .map((entry) => String(entry?.name ?? "").trim().toLowerCase())
        .filter(Boolean));
    const hasAttackTag = tagNames.has("ataque");
    const enhancementIds = ability.enhancements.map((entry) => String(entry.id ?? ""));
    const baseCasting = resolveCastingTime({
        manual: "auto",
        characteristics: ability.characteristics,
        categoryActions: resolvedCategories.map((entry) => Number(entry.castingActions ?? 0)),
        restrictionIds: abilityRestrictionIds(ability)
    });
    const issueKeys = {
        duplicate: "RMRPG.Item.Ability.Enhancements.Duplicate",
        rank: "RMRPG.Item.Ability.Enhancements.RequirementNotMetReactiveCasting",
        "casting-time": "RMRPG.Item.Ability.Enhancements.RequirementNotMetReactiveCasting",
        "needs-area": "RMRPG.Item.Ability.Enhancements.RequirementNeedsArea",
        "needs-destruction": "RMRPG.Item.Ability.Enhancements.RequirementNotMetPiercing"
    };
    const enhancements = ability.enhancements.map((entry, index) => {
        const description = String(describeEnhancement(entry.id, localize) ?? "").trim();
        const isLongDescription = description.length > 280 || description.includes("\n");
        const issues = enhancementIssues({
            id: String(entry.id ?? ""),
            index,
            enhancements: enhancementIds,
            characteristics: ability.characteristics,
            actorRank,
            baseCastingActions: baseCasting.actions
        });
        const requirementWarning = Array.from(new Set(issues.map((issue) => localize(issueKeys[issue])))).join(" ");
        return {
            ...entry,
            description,
            isLongDescription,
            requirementWarning
        };
    });
    const actorItems = item.parent?.items?.contents ?? [];
    const hasSpecialist = actorItems.some((candidate) => candidate.type === "feat" && String(candidate.name ?? "").trim().toLowerCase() === SPECIALIST_CASTER_FEAT);
    const enhancementLimit = enhancementSlots(hasSpecialist);
    context.abilityEnhancementLimit = enhancementLimit;
    context.abilityEnhancementLimitExceeded = ability.enhancements.length > enhancementLimit;
    context.abilityEnhancementSlotsLabel = game.i18n.format("RMRPG.Item.Ability.Enhancements.Slots", {
        used: ability.enhancements.length,
        max: enhancementLimit
    });
    // Tempo de conjuração e custo de reiki resolvidos pelas regras do livro.
    const castingResolved = resolveCastingTime({
        manual: ability.castingTime,
        characteristics: ability.characteristics,
        categoryActions: resolvedCategories.map((entry) => Number(entry.castingActions ?? 0)),
        restrictionIds: abilityRestrictionIds(ability),
        enhancements: enhancementIds
    });
    const autoCasting = resolveCastingTime({
        manual: "auto",
        characteristics: ability.characteristics,
        categoryActions: resolvedCategories.map((entry) => Number(entry.castingActions ?? 0)),
        restrictionIds: abilityRestrictionIds(ability),
        enhancements: enhancementIds
    });
    context.abilityCastingResolved = castingResolved;
    const castingLabel = (id) => {
        const option = abilityOptions.castingTimes.find((entry) => entry.value === id);
        return option?.label ?? id;
    };
    context.abilityCastingTimeOptions = abilityOptions.castingTimes.map((entry) => entry.value === "auto"
        ? { value: "auto", label: `${entry.label} (${castingLabel(autoCasting.id)})` }
        : entry);
    const reikiPlan = resolveReikiPlan({
        castingCost: ability.castingCost,
        characteristics: ability.characteristics,
        enhancements: enhancementIds
    });
    context.abilityReikiPlanLabel = describeReikiPlan(reikiPlan, localize);
    // Manifestação (só para habilidades de Criação).
    const hasCreation = resolvedCategories.some((entry) => entry.category === "criacao");
    context.abilityHasCreation = hasCreation;
    context.abilityManifestationMissing = hasCreation && !ability.manifestation;
    context.abilityManifestationOptions = MANIFESTATION_LEVELS.map((id) => ({
        value: id,
        label: id
            ? `${localize(`RMRPG.Item.Ability.Manifestation.Levels.${id}`)} — ${manifestationCost(id)} PC`
            : localize("RMRPG.Item.Ability.Manifestation.None")
    }));
    // Restrições do livro.
    context.abilityRestrictionOptions = [
        { value: "", label: localize("RMRPG.Item.Ability.Restrictions.None") },
        ...RESTRICTIONS.map((entry) => ({
            value: entry.id,
            label: `${localize(`RMRPG.Item.Ability.Restrictions.List.${entry.id}.Name`)} (${localize("RMRPG.Item.Ability.Restrictions.Advance")} ${entry.advance})`
        })),
        { value: CUSTOM_RESTRICTION, label: localize("RMRPG.Item.Ability.Restrictions.Custom") }
    ];
    context.abilityRestrictionIsCustom = ability.restrictions.id === CUSTOM_RESTRICTION || !ability.restrictions.id;
    context.abilityRestrictionHint = ability.restrictions.id && ability.restrictions.id !== CUSTOM_RESTRICTION
        ? localize(`RMRPG.Item.Ability.Restrictions.List.${ability.restrictions.id}.Desc`)
        : "";
    const restrictionTargets = characteristics.map((entry, index) => ({
        value: String(index),
        label: entry.id ? characteristicLabels.get(entry.id) ?? entry.id : localize("RMRPG.Item.Ability.Restrictions.TargetEmpty")
    }));
    const advancesTargetValue = ability.restrictions.advancesTarget === null || Number.isNaN(ability.restrictions.advancesTarget)
        ? ""
        : String(ability.restrictions.advancesTarget);
    context.ability = {
        ...resolvedAbility,
        restrictions: {
            ...ability.restrictions,
            advancesTarget: advancesTargetValue
        },
        categories,
        characteristics,
        enhancements
    };
    context.abilityCost = costInfo.totalCost;
    context.abilityCastingCostOptions = abilityOptions.castingCosts;
    context.abilityCharacteristicOptions = abilityOptions.characteristics;
    context.abilityEnhancementOptions = abilityOptions.enhancements;
    context.abilityCategoryLimit = costInfo.limits.categories;
    context.abilityCategoryLimitExceeded =
        costInfo.limits.categories !== null && resolvedCategories.length > costInfo.limits.categories;
    context.abilityCharacteristicLimitExceeded =
        costInfo.limits.characteristics !== null && ability.characteristics.length > costInfo.limits.characteristics;
    context.abilityRestrictionTargets = restrictionTargets;
    // Restrições adicionais (regra da casa).
    let multipleRestrictions = true;
    try {
        multipleRestrictions = Boolean(game.settings.get(SYSTEM_ID, "multipleRestrictions"));
    }
    catch {
        multipleRestrictions = true;
    }
    context.abilityMultipleRestrictions = multipleRestrictions;
    context.abilityExtraRestrictions = (ability.extraRestrictions ?? []).map((entry, index) => ({
        index,
        number: index + 2,
        id: entry.id,
        description: entry.description,
        advances: entry.advances,
        advancesTarget: entry.advancesTarget === null || Number.isNaN(entry.advancesTarget) ? "" : String(entry.advancesTarget),
        isCustom: entry.id === CUSTOM_RESTRICTION || !entry.id,
        hint: entry.id && entry.id !== CUSTOM_RESTRICTION ? localize(`RMRPG.Item.Ability.Restrictions.List.${entry.id}.Desc`) : ""
    }));
    context.abilityHasExtraRestrictions = context.abilityExtraRestrictions.length > 0;
    context.abilityHasOverRankingCharacteristics = characteristics.some((entry) => Boolean(entry.overRanking));
    context.abilityRestrictionsPlaceholder = localize("RMRPG.Item.Ability.Restrictions.Placeholder");
    const features = resolveAbilityFeatures({
        characteristics: ability.characteristics,
        categories: resolvedCategories.map((entry) => String(entry.category ?? "")),
        tags: Array.from(tagNames)
    });
    context.abilityFeatureState = {
        hasAttack: features.canAttack || hasAttackTag,
        hasArea: features.hasArea,
        hasCondition: features.hasCondition,
        hasSecondary: features.hasSecondary,
        hasDestruction: features.hasDestruction
    };
    context.abilityCostBreakdown = costInfo.breakdown;
    const abilityAdditionalSettings = normalizeAbilityConfig(context.system?.abilityConfig);
    context.abilityAdditionalSettings = abilityAdditionalSettings;
    context.abilityDamageTypeOptions = damageTypeOptions;
    context.abilityAttackAttributeOptions = [
        {
            value: "default",
            label: localize("RMRPG.Item.Ability.AdditionalSettings.UseCastingAttribute")
        },
        ...(Array.isArray(context.attributeOptions) ? context.attributeOptions : [])
    ];
    context.abilitySecondaryAttributeOptions = DERIVED_CONFIG.filter((entry) => entry.key !== "iniciativa").map((entry) => ({
        value: entry.key,
        label: localize(entry.labelKey)
    }));
    const categoryTags = categories
        .map((entry) => ({
        name: getCategoryTag(entry.category, localize),
        tooltip: getCategoryTooltip(entry.category, localize)
    }))
        .filter((entry) => entry.name);
    const hasCarefulEnhancement = ability.enhancements.some((entry) => entry.id === "conjuracao-cuidadosa");
    const hasDestructiveEnhancement = ability.enhancements.some((entry) => entry.id === "conjuracao-destrutiva");
    const hasPiercingEnhancement = ability.enhancements.some((entry) => entry.id === "perfuracao");
    const carefulTag = hasCarefulEnhancement
        ? {
            name: localize("RMRPG.Item.Ability.Tags.Cuidadosa"),
            tooltip: localize("RMRPG.Item.Ability.Enhancement.ConjuracaoCuidadosa"),
            isCategory: true,
            isCareful: true
        }
        : null;
    const destructiveTag = hasDestructiveEnhancement
        ? {
            name: localize("RMRPG.Item.Ability.Tags.Destrutiva"),
            tooltip: localize("RMRPG.Item.Ability.Enhancement.ConjuracaoDestrutiva"),
            isOffensiveTrait: true
        }
        : null;
    const piercingTag = hasPiercingEnhancement
        ? {
            name: `${localize("RMRPG.Item.Ability.Tags.Perfurante")} ${rankBonus}`,
            tooltip: localize("RMRPG.Item.Ability.Enhancement.Perfuracao"),
            isOffensiveTrait: true
        }
        : null;
    if (categoryTags.length || carefulTag || destructiveTag || piercingTag) {
        const categoryTagNames = new Set(listCategoryTags(localize).map((tag) => tag.toLowerCase()));
        const managedTagMap = new Map();
        for (const entry of categoryTags) {
            const key = String(entry.name ?? "").toLowerCase();
            if (!key)
                continue;
            managedTagMap.set(key, {
                name: entry.name,
                tooltip: entry.tooltip,
                isCategory: true
            });
        }
        if (carefulTag?.name) {
            const carefulKey = String(carefulTag.name).toLowerCase();
            if (carefulKey) {
                managedTagMap.set(carefulKey, carefulTag);
            }
        }
        if (destructiveTag?.name) {
            const destructiveKey = String(destructiveTag.name).toLowerCase();
            if (destructiveKey) {
                managedTagMap.set(destructiveKey, destructiveTag);
            }
        }
        if (piercingTag?.name) {
            const piercingKey = String(piercingTag.name).toLowerCase();
            if (piercingKey) {
                managedTagMap.set(piercingKey, piercingTag);
            }
        }
        const merged = [];
        const seen = new Set();
        for (const entry of context.tagEntries ?? []) {
            const key = String(entry.name ?? "").toLowerCase();
            if (!key || seen.has(key))
                continue;
            if (categoryTagNames.has(key))
                continue;
            if (managedTagMap.has(key))
                continue;
            merged.push(entry);
            seen.add(key);
        }
        for (const [key, managedTag] of managedTagMap.entries()) {
            if (seen.has(key))
                continue;
            merged.push({
                name: managedTag.name,
                tooltip: managedTag.tooltip,
                locked: true,
                isCategory: Boolean(managedTag.isCategory),
                isCareful: Boolean(managedTag.isCareful),
                isOffensiveTrait: Boolean(managedTag.isOffensiveTrait)
            });
            seen.add(key);
        }
        context.tagEntries = merged;
    }
};
