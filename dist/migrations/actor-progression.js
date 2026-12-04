/**
 * Migração 2 (Etapa 2): progressão automática do personagem jogador.
 * Função pura — recebe os dados-fonte do ator e devolve as atualizações necessárias.
 *
 * - Evoluções em texto passam a ser objetos { description, benefit, attrA, attrB }.
 * - HP máximo, PC total e Cargas de Reiki passam a ser calculados; o que o jogador tinha
 *   digitado vira um "ajuste" (bonus), para que nenhum valor existente mude.
 *   Valores iguais aos padrões antigos do sistema são tratados como "nunca editados".
 */
import { RANK_BONUS_BY_RANK } from "../constants.js";
import { computePcTotal, computePlayerHpMax, computeReikiMax, listAdvancements, rankFromEvolutions } from "../rules/progression.js";
const LEGACY_DEFAULT_HP_MAX = new Set([10, 20]);
const LEGACY_DEFAULT_PC_TOTAL = new Set([0]);
const finite = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};
export const migrateActorProgression = (source) => {
    const updates = {};
    if (!source || source.type !== "player")
        return updates;
    const system = source.system ?? {};
    const player = system.player ?? {};
    const rawAdvancements = player.advancements && typeof player.advancements === "object" ? player.advancements : {};
    for (const [key, value] of Object.entries(rawAdvancements)) {
        if (typeof value === "string" || value === null) {
            updates[`system.player.advancements.${key}`] = {
                description: String(value ?? ""),
                benefit: "",
                attrA: "",
                attrB: ""
            };
        }
    }
    const advancements = listAdvancements(rawAdvancements);
    const rank = rankFromEvolutions(advancements.length);
    if (finite(system.hp?.bonus) === null) {
        const oldMax = finite(system.hp?.max);
        const computed = computePlayerHpMax({ advancements, finalTouch: "", bonus: 0 });
        updates["system.hp.bonus"] = oldMax === null || LEGACY_DEFAULT_HP_MAX.has(oldMax) ? 0 : Math.floor(oldMax - computed);
    }
    if (finite(player.pc?.bonus) === null) {
        const oldTotal = finite(player.pc?.total);
        const computed = computePcTotal(advancements.length, 0);
        updates["system.player.pc.bonus"] =
            oldTotal === null || LEGACY_DEFAULT_PC_TOTAL.has(oldTotal) ? 0 : Math.floor(oldTotal - computed);
    }
    if (finite(player.reiki?.bonus) === null) {
        const oldMax = finite(player.reiki?.max);
        const computed = computeReikiMax(RANK_BONUS_BY_RANK[rank.rank], 0);
        // 3 era o padrão fixo antigo (igual a BR + 1 no Rank D): tratado como não editado.
        updates["system.player.reiki.bonus"] = oldMax === null || oldMax === 3 ? 0 : Math.floor(oldMax - computed);
    }
    if (player.finalTouch === undefined)
        updates["system.player.finalTouch"] = "";
    if (player.aspect === undefined)
        updates["system.player.aspect"] = "";
    if (player.rest?.pausesUsed === undefined)
        updates["system.player.rest.pausesUsed"] = 0;
    return updates;
};
