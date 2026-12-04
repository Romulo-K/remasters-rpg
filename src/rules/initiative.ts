/**
 * Iniciativa (livro, Cap. 6): d20 + Atenção.
 * Desempate: maior Atenção age primeiro; persistindo o empate entre PJ e PN, o PJ age primeiro.
 * O desempate é codificado nas casas decimais (Atenção/100 + 0,001 para PJs), que não alteram
 * a parte inteira exibida da iniciativa.
 */
/** "@initiativeConditions" soma penalidades de condições (ex.: Surdo −1). */
export const INITIATIVE_FORMULA = "1d20 + @attributes.atencao.value + @initiativeConditions + @initiativeTiebreak";
export const INITIATIVE_DECIMALS = 3;

export const computeInitiativeTiebreak = (atencao: unknown, isPlayer: boolean) => {
  const value = Number(atencao);
  const safe = Number.isFinite(value) ? Math.max(0, Math.min(99, Math.floor(value))) : 0;
  return Number((safe / 100 + (isPlayer ? 0.001 : 0)).toFixed(3));
};
