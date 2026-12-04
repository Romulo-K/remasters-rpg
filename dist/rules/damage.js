/**
 * Regras puras de dano (livro, Cap. 6 — Resistência, Tipos de Dano, Sucessos Críticos;
 * Cap. 3 — Surto de Reiki: Absorver).
 */
export const DAMAGE_TYPES = ["physical", "elemental", "mental", "deteriorating", "none"];
/** Tipos que podem ser reduzidos por resistência ("none" = dano sem tipo, nunca reduzido). */
export const RESISTIBLE_TYPES = ["physical", "elemental", "mental", "deteriorating"];
export const CRITICAL_DAMAGE_MULTIPLIER = 2;
export const normalizeDamageTypeKey = (value) => {
    const raw = String(value ?? "").trim().toLowerCase();
    return DAMAGE_TYPES.includes(raw) ? raw : "none";
};
const toInt = (value) => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
};
/** Agrupa partes de dano por tipo, somando valores (o mínimo de cada tipo é 0). */
export const groupDamageParts = (parts) => {
    const totals = new Map();
    for (const part of parts) {
        const type = normalizeDamageTypeKey(part.type);
        totals.set(type, (totals.get(type) ?? 0) + toInt(part.amount));
    }
    return DAMAGE_TYPES.filter((type) => totals.has(type)).map((type) => ({ type, amount: Math.max(0, totals.get(type) ?? 0) }));
};
/** Multiplica cada parte (crítico ×2, metade ×0,5, falha catastrófica ×2), arredondando para baixo. */
export const scaleDamageParts = (parts, multiplier) => {
    const safe = Number.isFinite(multiplier) && multiplier >= 0 ? multiplier : 1;
    return parts.map((part) => ({ type: part.type, amount: Math.max(0, Math.floor(toInt(part.amount) * safe)) }));
};
export const sumDamageParts = (parts) => parts.reduce((sum, part) => sum + Math.max(0, toInt(part.amount)), 0);
/**
 * Multiplicador de dano em área por resultado do teste de resistência do alvo:
 * Sucesso Crítico → 0; Sucesso → ½; Falha → 1; Falha Catastrófica → 2.
 */
export const AREA_DAMAGE_MULTIPLIER = {
    "critical-success": 0,
    success: 0.5,
    failure: 1,
    "critical-failure": 2
};
/**
 * Aplica dano a um alvo:
 * 1. multiplicador (crítico/área) por tipo;
 * 2. resistência de cada tipo, separadamente, menos a perfuração (dano sem tipo nunca é reduzido);
 * 3. Absorver (Surto de Reiki: 2 × BR);
 * 4. HP temporário absorve primeiro;
 * 5. o restante reduz o HP (mínimo 0).
 */
export const computeDamageApplication = (params) => {
    const grouped = groupDamageParts(params.parts);
    const scaled = scaleDamageParts(grouped, params.multiplier ?? 1);
    const piercing = Math.max(0, toInt(params.piercing));
    const resistances = params.resistances ?? {};
    const byType = scaled.map((part) => {
        const baseResistance = part.type === "none" ? 0 : Math.max(0, toInt(resistances[part.type]));
        const ignored = Math.min(baseResistance, piercing);
        const resistance = baseResistance - ignored;
        return {
            type: part.type,
            raw: part.amount,
            resistance,
            ignored,
            final: Math.max(0, part.amount - resistance)
        };
    });
    const afterResistance = byType.reduce((sum, entry) => sum + entry.final, 0);
    const soak = Math.min(afterResistance, Math.max(0, toInt(params.soak)));
    const afterSoak = afterResistance - soak;
    const tempBefore = Math.max(0, toInt(params.tempHp));
    const absorbedByTemp = Math.min(tempBefore, afterSoak);
    const hpDamage = afterSoak - absorbedByTemp;
    const hpBefore = Math.max(0, toInt(params.hp));
    return {
        byType,
        afterResistance,
        soak,
        afterSoak,
        absorbedByTemp,
        hpDamage,
        tempBefore,
        tempAfter: tempBefore - absorbedByTemp,
        hpBefore,
        hpAfter: Math.max(0, hpBefore - hpDamage)
    };
};
/** Absorver (Surto de Reiki): reduz o dano recebido em 2 × Bônus de Rank. */
export const computeSoak = (rankBonus) => Math.max(0, toInt(rankBonus) * 2);
