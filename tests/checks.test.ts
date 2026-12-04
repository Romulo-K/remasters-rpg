import { describe, expect, it } from "vitest";
import { resolveBaseOutcome, resolveCheckOutcome } from "../src/rules/checks";

describe("graus de sucesso (livro, Cap. 5)", () => {
  it("sucesso crítico com CD + 10 ou mais", () => {
    expect(resolveBaseOutcome(25, 15, 10)).toBe("critical-success");
    expect(resolveBaseOutcome(24, 15, 10)).toBe("success");
  });

  it("CD + 5 não é mais crítico", () => {
    expect(resolveBaseOutcome(20, 15, 10)).toBe("success");
  });

  it("falha catastrófica com CD − 10 ou menos", () => {
    expect(resolveBaseOutcome(5, 15, 4)).toBe("critical-failure");
    expect(resolveBaseOutcome(6, 15, 5)).toBe("failure");
  });

  it("sucesso quando o total é igual à CD", () => {
    expect(resolveBaseOutcome(15, 15, 10)).toBe("success");
    expect(resolveBaseOutcome(14, 15, 10)).toBe("failure");
  });

  it("20 natural é sempre sucesso crítico e 1 natural sempre falha catastrófica", () => {
    expect(resolveBaseOutcome(12, 30, 20)).toBe("critical-success");
    expect(resolveBaseOutcome(40, 15, 1)).toBe("critical-failure");
  });

  it("passos deslocam o grau, mas não alteram 1 ou 20 naturais", () => {
    expect(resolveCheckOutcome({ total: 14, dc: 15, naturalD20: 10, successSteps: 1 })).toBe("success");
    expect(resolveCheckOutcome({ total: 15, dc: 15, naturalD20: 10, successSteps: 5 })).toBe("critical-success");
    expect(resolveCheckOutcome({ total: 15, dc: 15, naturalD20: 10, failureSteps: 1 })).toBe("failure");
    expect(resolveCheckOutcome({ total: 2, dc: 15, naturalD20: 1, successSteps: 3 })).toBe("critical-failure");
  });
});
