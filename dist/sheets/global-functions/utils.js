import { sumStackedModifiers } from "../../rules/modifiers.js";
export { formatSigned } from "../../utils/text.js";
export const localize = (key, data) => data ? game.i18n.format(key, data) : game.i18n.localize(key);
export const parseNumericInput = (rawValue) => {
    const trimmed = String(rawValue ?? "").trim();
    if (trimmed === "") {
        return 0;
    }
    const parsed = Number(trimmed.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
};
export const clampInteger = (value, min, max) => {
    if (!Number.isFinite(value))
        return min;
    return Math.max(min, Math.min(max, Math.floor(value)));
};
export const normalizeBonusArray = (bonuses) => {
    if (Array.isArray(bonuses))
        return bonuses;
    if (bonuses && typeof bonuses === "object") {
        return Object.values(bonuses);
    }
    return [];
};
/** Soma respeitando as regras de acúmulo por tipo (livro, Cap. 5). */
export const sumModifiers = (modifiers) => sumStackedModifiers(modifiers);
