import { normalizeAbilityConfig } from "../../abilities/normalizers.js";
import { normalizeBonusArray } from "../global-functions/utils.js";
import { calculateAbilityCost, sanitizeAbilityData } from "../../abilities/rules.js";
import { resolveAbilityCategories } from "../../abilities/category-links.js";
import { mergeManagedTags } from "../../utils/tags.js";
import { traitsFromForm } from "./context/weapon.js";
export const coerceIndexedCollection = (value) => {
    if (Array.isArray(value))
        return value;
    if (!value || typeof value !== "object")
        return null;
    return Object.entries(value)
        .filter(([key]) => /^\d+$/.test(key))
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([, entry]) => entry);
};
export const syncAbilityAutoTags = (rawTags, ability) => {
    const managedNames = new Set(["ataque", "area", "condicao", "destruicao"]);
    const characteristics = Array.isArray(ability?.characteristics) ? ability.characteristics : [];
    const hasDestruction = characteristics.some((entry) => String(entry?.id ?? "") === "destruicao");
    const hasArea = characteristics.some((entry) => String(entry?.id ?? "") === "area");
    const categories = Array.isArray(ability?.categories) ? ability.categories : [];
    const hasCondition = characteristics.some((entry) => String(entry?.id ?? "") === "condicao") ||
        categories.some((entry) => String(entry?.category ?? "") === "condicao");
    const autoTags = [];
    // Afetar outra criatura de forma negativa exige Ataque de Habilidade (exceto em Área: teste contra CDE).
    if (hasDestruction) {
        autoTags.push({ name: "destruicao", tooltip: "" });
    }
    if ((hasDestruction || hasCondition) && !hasArea) {
        autoTags.push({ name: "ataque", tooltip: "" });
    }
    if (hasArea) {
        autoTags.push({ name: "area", tooltip: "" });
    }
    if (hasCondition) {
        autoTags.push({ name: "condicao", tooltip: "" });
    }
    return mergeManagedTags({
        current: rawTags,
        managed: autoTags,
        managedNames
    });
};
/**
 * Ajusta os dados enviados pelo formulário de item (já expandidos) antes de salvar.
 * Usado pelas fichas V1 (_updateObject) e V2 (_processFormData).
 */
export const transformItemSubmit = (item, expanded) => {
    const weapon = expanded?.system?.weapon;
    if (weapon?.hit?.bonuses && !Array.isArray(weapon.hit.bonuses)) {
        weapon.hit.bonuses = normalizeBonusArray(weapon.hit.bonuses);
    }
    if (weapon?.damage?.bonuses && !Array.isArray(weapon.damage.bonuses)) {
        weapon.damage.bonuses = normalizeBonusArray(weapon.damage.bonuses);
    }
    // Editor de traços: converte o mapa do formulário na lista estruturada system.weapon.traits.
    if (expanded?.rmrpgTraits && item.type === "weapon") {
        expanded.system ??= {};
        expanded.system.weapon ??= {};
        expanded.system.weapon.traits = traitsFromForm(expanded.rmrpgTraits);
    }
    delete expanded.rmrpgTraits;
    if (item.type === "ability") {
        expanded.system = expanded.system ?? {};
        const submittedAbility = expanded.system?.ability;
        if (submittedAbility && typeof submittedAbility === "object") {
            const submittedCategories = coerceIndexedCollection(submittedAbility.categories);
            const submittedCharacteristics = coerceIndexedCollection(submittedAbility.characteristics);
            const submittedEnhancements = coerceIndexedCollection(submittedAbility.enhancements);
            const submittedExtraRestrictions = coerceIndexedCollection(submittedAbility.extraRestrictions);
            if (submittedExtraRestrictions) {
                // Mescla por posição com as existentes (o formulário pode não trazer todos os campos).
                const current = Array.isArray(item.system?.ability?.extraRestrictions) ? item.system.ability.extraRestrictions : [];
                submittedAbility.extraRestrictions = submittedExtraRestrictions.map((entry, index) => ({
                    ...(current[index] ?? {}),
                    ...(entry ?? {})
                }));
            }
            if (submittedCategories) {
                submittedAbility.categories = submittedCategories;
            }
            if (submittedCharacteristics) {
                submittedAbility.characteristics = submittedCharacteristics;
            }
            if (submittedEnhancements) {
                submittedAbility.enhancements = submittedEnhancements;
            }
        }
        const currentAbility = item.system?.ability ?? {};
        const mergedAbility = foundry.utils.mergeObject(currentAbility, expanded.system?.ability ?? {}, {
            inplace: false,
            overwrite: true
        });
        const actorRank = item.parent?.documentName === "Actor" ? String(item.parent.system?.rank?.value ?? "") : null;
        const ability = sanitizeAbilityData(mergedAbility, { actorRank });
        const resolvedCategories = resolveAbilityCategories(item, ability);
        const resolvedAbility = sanitizeAbilityData({ ...ability, categories: resolvedCategories }, { actorRank });
        expanded.system.ability = resolvedAbility;
        expanded.system.cost = calculateAbilityCost(resolvedAbility, { actorRank }).totalCost;
        const submittedAbilityConfig = expanded.system?.abilityConfig;
        if (submittedAbilityConfig && typeof submittedAbilityConfig === "object") {
            const submittedAttackBonuses = coerceIndexedCollection(submittedAbilityConfig.attack?.bonuses);
            const submittedDamageBonuses = coerceIndexedCollection(submittedAbilityConfig.damage?.bonuses);
            if (submittedAttackBonuses) {
                submittedAbilityConfig.attack.bonuses = submittedAttackBonuses;
            }
            if (submittedDamageBonuses) {
                submittedAbilityConfig.damage.bonuses = submittedDamageBonuses;
            }
        }
        const currentAbilityConfig = item.system?.abilityConfig ?? {};
        const mergedAbilityConfig = foundry.utils.mergeObject(currentAbilityConfig, submittedAbilityConfig ?? {}, {
            inplace: false,
            overwrite: true
        });
        expanded.system.abilityConfig = normalizeAbilityConfig(mergedAbilityConfig);
        expanded.system.tags = syncAbilityAutoTags(expanded.system.tags ?? item.system?.tags, resolvedAbility);
    }
    return expanded;
};
