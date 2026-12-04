import { describe, expect, it } from "vitest";
import { resolveAppliedModifiers, sumStackedModifiers } from "../src/rules/modifiers";

const m = (kind: string, value: number, checked = true) => ({ kind, value, checked });

describe("acúmulo de modificadores (livro, Cap. 5)", () => {
  it("componentes base sempre somam", () => {
    expect(sumStackedModifiers([m("attribute", 3), m("rank", 2), m("training", 1)])).toBe(6);
  });

  it("bônus do mesmo tipo: vale só o maior", () => {
    expect(sumStackedModifiers([m("situational", 4), m("situational", 2)])).toBe(4);
    expect(sumStackedModifiers([m("state", 2), m("state", 3), m("ability", 2)])).toBe(5);
  });

  it("bônus de tipos diferentes somam", () => {
    expect(sumStackedModifiers([m("state", 2), m("ability", 2), m("situational", 2)])).toBe(6);
  });

  it("penalidades do mesmo tipo: vale só a maior", () => {
    expect(sumStackedModifiers([m("situational", -2), m("situational", -4)])).toBe(-4);
  });

  it("bônus e penalidade do mesmo tipo convivem", () => {
    expect(sumStackedModifiers([m("situational", 2), m("situational", -1)])).toBe(1);
  });

  it("penalidades sem tipo sempre acumulam", () => {
    expect(sumStackedModifiers([m("untyped", -5), m("untyped", -5), m("untyped", -2)])).toBe(-12);
  });

  it("modificadores desmarcados não contam", () => {
    expect(sumStackedModifiers([m("attribute", 3), m("ability", 4, false)])).toBe(3);
  });

  it("tipo desconhecido é tratado como sem tipo", () => {
    expect(sumStackedModifiers([m("qualquer", 1), m("qualquer", 1)])).toBe(2);
  });

  it("indica quais modificadores foram ignorados (exemplo do escudo + cobertura)", () => {
    expect(resolveAppliedModifiers([m("situational", 4), m("situational", 2)])).toEqual([true, false]);
  });
});
