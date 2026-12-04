/**
 * Progressão de personagem (livro, Cap. 1 — Rank, Estatísticas, Toques Finais e Evolução).
 * Módulo puro: sem APIs do Foundry.
 */
import { ADVANCEMENTS_PER_RANK, RANK_BONUS_BY_RANK, RANKS } from "../constants.js";
export const BASE_HP = 20;
export const HP_PER_EVOLUTION = 5;
export const HP_EVOLUTION_BENEFIT = 10;
export const FINAL_TOUCH_HP = 15;
export const BASE_PC = 30;
export const PC_PER_EVOLUTION = 12;
export const STARTING_CREDITS = 40;
export const STARTING_TRAININGS = 4;
export const ATTRIBUTE_MIN = 1;
export const ATTRIBUTE_MAX = 10;
/** No Rank S o aumento de atributo vem a cada três evoluções. */
export const RANK_S_ATTRIBUTE_STEP = 3;
export const ATTRIBUTE_KEYS = ["corpo", "coordenacao", "agilidade", "atencao", "mente", "carisma"];
export const EVOLUTION_BENEFITS = ["feat", "hp", "enhancement"];
export const FINAL_TOUCHES = ["hp", "feat", "enhancement"];
const LAST_RANK_INDEX = RANKS.length - 1;
/** Evoluções necessárias para chegar ao Rank S (16 → S começa na 17ª). */
const EVOLUTIONS_BEFORE_S = LAST_RANK_INDEX * ADVANCEMENTS_PER_RANK;
const isAttributeKey = (value) => ATTRIBUTE_KEYS.includes(value);
export const normalizeAdvancement = (raw) => {
    if (typeof raw === "string")
        return { description: raw, benefit: "", attrA: "", attrB: "" };
    const source = raw && typeof raw === "object" ? raw : {};
    const benefit = EVOLUTION_BENEFITS.includes(source.benefit) ? source.benefit : "";
    return {
        description: String(source.description ?? ""),
        benefit,
        attrA: isAttributeKey(source.attrA) ? source.attrA : "",
        attrB: isAttributeKey(source.attrB) ? source.attrB : ""
    };
};
export const extractAdvancementIndex = (key) => {
    const match = String(key).match(/(\d+)/);
    return match ? Number(match[1]) : 0;
};
export const sortAdvancementKeys = (keys) => [...keys].sort((a, b) => {
    const diff = extractAdvancementIndex(a) - extractAdvancementIndex(b);
    return diff !== 0 ? diff : a.localeCompare(b);
});
/** Lista ordenada das evoluções (a 1ª entrada é a 1ª evolução). */
export const listAdvancements = (raw) => {
    const source = raw && typeof raw === "object" ? raw : {};
    return sortAdvancementKeys(Object.keys(source)).map((key) => ({ key, ...normalizeAdvancement(source[key]) }));
};
/**
 * Rank pelo número de evoluções: D 0–4, C 5–8, B 9–12, A 13–16, S 17+.
 */
export const rankIndexFromEvolutions = (evolutions) => {
    const safe = Math.max(0, Math.floor(evolutions));
    if (safe === 0)
        return 0;
    return Math.min(LAST_RANK_INDEX, Math.floor((safe - 1) / ADVANCEMENTS_PER_RANK));
};
export const rankFromEvolutions = (evolutions) => {
    const rankIndex = rankIndexFromEvolutions(evolutions);
    const rank = RANKS[rankIndex];
    return {
        rank,
        rankIndex,
        bonus: RANK_BONUS_BY_RANK[rank],
        nextRankAt: rankIndex < LAST_RANK_INDEX ? (rankIndex + 1) * ADVANCEMENTS_PER_RANK + 1 : null
    };
};
/** Sigla da evolução de número n (1 = D1, 4 = D4, 5 = C1, 17 = S1, 18 = S2…). */
export const evolutionCode = (evolutionNumber) => {
    const n = Math.max(1, Math.floor(evolutionNumber));
    const { rank, rankIndex } = rankFromEvolutions(n);
    const step = rankIndex === LAST_RANK_INDEX ? n - EVOLUTIONS_BEFORE_S : ((n - 1) % ADVANCEMENTS_PER_RANK) + 1;
    return `${rank}${step}`;
};
/** A cada quatro evoluções: aumento de atributo (no Rank S, a cada três evoluções). */
export const isAttributeMilestone = (evolutionNumber) => {
    const n = Math.floor(evolutionNumber);
    if (n <= 0)
        return false;
    if (n <= EVOLUTIONS_BEFORE_S)
        return n % ADVANCEMENTS_PER_RANK === 0;
    return (n - EVOLUTIONS_BEFORE_S) % RANK_S_ATTRIBUTE_STEP === 0;
};
/** A cada quatro evoluções (até o Rank A) o personagem recebe um treinamento novo. */
export const isTrainingMilestone = (evolutionNumber) => {
    const n = Math.floor(evolutionNumber);
    return n > 0 && n <= EVOLUTIONS_BEFORE_S && n % ADVANCEMENTS_PER_RANK === 0;
};
/** Aumentos de atributo vindos das evoluções (dois atributos diferentes +1 cada). */
export const computeAttributeIncreases = (advancements) => {
    const increases = {
        corpo: 0,
        coordenacao: 0,
        agilidade: 0,
        atencao: 0,
        mente: 0,
        carisma: 0
    };
    advancements.forEach((entry, index) => {
        if (!isAttributeMilestone(index + 1))
            return;
        const picks = [entry.attrA, entry.attrB].filter(isAttributeKey);
        const unique = [...new Set(picks)];
        unique.forEach((key) => {
            increases[key] += 1;
        });
    });
    return increases;
};
export const clampAttribute = (value) => Math.max(ATTRIBUTE_MIN, Math.min(ATTRIBUTE_MAX, Math.floor(value)));
export const applyAttributeIncrease = (base, increase) => Math.min(ATTRIBUTE_MAX, Math.floor(base) + Math.max(0, Math.floor(increase)));
export const countBenefit = (advancements, benefit) => advancements.filter((entry) => entry.benefit === benefit).length;
export const computePlayerHpMax = (params) => {
    const evolutions = params.advancements.length;
    const hpBenefits = countBenefit(params.advancements, "hp");
    const finalTouchHp = params.finalTouch === "hp" ? FINAL_TOUCH_HP : 0;
    const bonus = Number.isFinite(params.bonus) ? Math.floor(params.bonus) : 0;
    return Math.max(1, BASE_HP + HP_PER_EVOLUTION * evolutions + HP_EVOLUTION_BENEFIT * hpBenefits + finalTouchHp + bonus);
};
export const computePcTotal = (evolutions, bonus) => Math.max(0, BASE_PC + PC_PER_EVOLUTION * Math.max(0, Math.floor(evolutions)) + (Number.isFinite(bonus) ? Math.floor(bonus) : 0));
/** Cargas de Reiki = BR + 1 (+ ajustes). */
export const computeReikiMax = (rankBonus, bonus) => Math.max(0, Math.floor(rankBonus) + 1 + (Number.isFinite(bonus) ? Math.floor(bonus) : 0));
/** Quantos treinamentos, vantagens e aprimoramentos as escolhas de criação/evolução concedem. */
export const computeAllowances = (advancements, finalTouch) => {
    const trainingMilestones = advancements.filter((_, index) => isTrainingMilestone(index + 1)).length;
    return {
        trainings: STARTING_TRAININGS + trainingMilestones,
        feats: countBenefit(advancements, "feat") + (finalTouch === "feat" ? 1 : 0),
        enhancements: countBenefit(advancements, "enhancement") + (finalTouch === "enhancement" ? 1 : 0)
    };
};
