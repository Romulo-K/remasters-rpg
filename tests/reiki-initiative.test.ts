import { describe, expect, it } from "vitest";
import { getSurgeBonus, isReikiCheckFailure } from "../src/rules/reiki";
import { computeInitiativeTiebreak } from "../src/rules/initiative";

describe("Surto de Reiki — Ultrapassar Limites", () => {
  it("segue a tabela por rank", () => {
    expect(["D", "C", "B", "A", "S"].map(getSurgeBonus)).toEqual([2, 2, 3, 3, 4]);
  });
  it("rank inválido usa D", () => {
    expect(getSurgeBonus("Z")).toBe(2);
    expect(getSurgeBonus(undefined)).toBe(2);
  });
});

describe("Checagem de Reiki (1d6, CD 3)", () => {
  it("perde carga com 1 ou 2", () => {
    expect([1, 2, 3, 4, 5, 6].map((v) => isReikiCheckFailure(v))).toEqual([true, true, false, false, false, false]);
  });
  it("Dado de Reiki Aprimorado reduz a CD em 1", () => {
    expect(isReikiCheckFailure(2, 2)).toBe(false);
    expect(isReikiCheckFailure(1, 2)).toBe(true);
  });
});

describe("desempate de iniciativa", () => {
  it("maior Atenção vence empates", () => {
    expect(computeInitiativeTiebreak(4, false)).toBeGreaterThan(computeInitiativeTiebreak(3, true));
  });
  it("com Atenção igual, PJ age antes de PN", () => {
    expect(computeInitiativeTiebreak(3, true)).toBeGreaterThan(computeInitiativeTiebreak(3, false));
  });
  it("nunca altera a parte inteira", () => {
    expect(computeInitiativeTiebreak(10, true)).toBeLessThan(1);
  });
});
