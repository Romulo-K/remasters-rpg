import { describe, expect, it } from "vitest";
import {
  applyDeathResult,
  applyRotting,
  applyWeakened,
  attackerBonusesAgainst,
  autoFailsDerived,
  conditionMovement,
  conditionRollModifiers,
  continuousDamageParts,
  deathFailureFromDamage,
  defensePenalty,
  drainedReduction,
  emptyDeathState,
  exposedReduction,
  followsDeathRules,
  hitsBecomeCritical,
  mergeGrade,
  resolveConditionCheck,
  resolveDeathCheck,
  weakenedReduction
} from "../src/rules/condition-effects";

const c = (id: string, grade = 1, detail = "") => ({ id, grade, detail });

describe("modificadores de rolagem", () => {
  it("Medo e Cego em ataques", () => {
    const values = conditionRollModifiers([c("medo", 1), c("cego", 1)], { type: "attack", category: "ranged" }).map((m) => m.value);
    expect(values).toEqual([-1, -2]);
    expect(conditionRollModifiers([c("cego", 1)], { type: "attack", category: "melee" })).toEqual([]);
    expect(conditionRollModifiers([c("cego", 3)], { type: "attack", category: "melee" })[0].value).toBe(-3);
  });
  it("Derrubado só em corpo a corpo; Enfurecido vem como opcional", () => {
    const melee = conditionRollModifiers([c("derrubado"), c("enfurecido")], { type: "attack", category: "melee" });
    expect(melee.map((m) => [m.condition, m.optional ?? false])).toEqual([
      ["enfurecido", true],
      ["derrubado", false]
    ]);
  });
  it("testes simples: Cego 2º, Medo 3º mental, Surdo 3º Carisma, Dormindo Observar", () => {
    const mods = conditionRollModifiers([c("cego", 2), c("medo", 3), c("surdo", 3), c("dormindo", 1)], {
      type: "skill",
      attribute: "carisma",
      skillKey: "observar"
    });
    expect(mods.map((m) => m.value)).toEqual([-2, -3, -3, -1]);
  });
  it("testes de atributo: Atordoado e Medo em Determinação, Fadigado sem tipo", () => {
    const mods = conditionRollModifiers([c("atordoado"), c("medo", 2), c("fadigado")], { type: "derived", derivedKey: "determinacao" });
    expect(mods.map((m) => [m.value, m.kind])).toEqual([
      [-1, "situational"],
      [-2, "situational"],
      [-2, "untyped"]
    ]);
    expect(autoFailsDerived([c("incapacitado")], "reflexo")).toBe(true);
  });
  it("iniciativa (Surdo) e morte (Condenado)", () => {
    expect(conditionRollModifiers([c("surdo")], { type: "initiative" })[0].value).toBe(-1);
    expect(conditionRollModifiers([c("condenado")], { type: "death" })[0].value).toBe(-2);
  });
  it("bônus contra o alvo e crítico contra Incapacitado", () => {
    expect(attackerBonusesAgainst([c("preso"), c("derrubado")], "melee").map((m) => m.value)).toEqual([2, 2]);
    expect(attackerBonusesAgainst([c("derrubado")], "ranged")).toEqual([]);
    expect(hitsBecomeCritical([c("incapacitado")])).toBe(true);
  });
});

describe("valores derivados", () => {
  it("VD: maior penalidade situacional", () => {
    expect(defensePenalty([c("dormindo", 2), c("desprevenido")])).toBe(-2);
    expect(defensePenalty([c("dormindo", 1)])).toBe(0);
  });
  it("movimento: Lentidão, Derrubado, Preso", () => {
    expect(conditionMovement(5, [c("lentidao")])).toBe(4);
    expect(conditionMovement(5, [c("derrubado")])).toBe(1);
    expect(conditionMovement(5, [c("preso"), c("lentidao")])).toBe(0);
  });
  it("Enfraquecido, Desprotegido e Drenado", () => {
    expect(weakenedReduction([c("enfraquecido", 3, "vigor")])).toEqual({ key: "vigor", value: 3 });
    expect(applyWeakened(3, 4)).toBe(1);
    expect(exposedReduction([c("desprotegido", 2, "physical")])).toEqual({ type: "physical", value: 2 });
    expect(drainedReduction([c("drenado", 1, "8")])).toBe(8);
  });
});

describe("turno", () => {
  it("Efeito Contínuo: 5 por grau do tipo escolhido", () => {
    expect(continuousDamageParts([c("efeito-continuo", 3, "elemental")])).toEqual([{ type: "elemental", amount: 15 }]);
    expect(continuousDamageParts([c("efeito-continuo", 1, "")])).toEqual([{ type: "none", amount: 5 }]);
  });
  it("checagem de condição CD 10 reduz um grau", () => {
    expect(resolveConditionCheck(2, 10)).toEqual({ success: true, next: 1, ended: false });
    expect(resolveConditionCheck(1, 15)).toEqual({ success: true, next: 0, ended: true });
    expect(resolveConditionCheck(3, 9)).toEqual({ success: false, next: 3, ended: false });
  });
  it("Apodrecimento reduz cura; 4º grau vira dano", () => {
    expect(applyRotting(12, [c("apodrecimento", 2)])).toEqual({ heal: 2, damage: 0 });
    expect(applyRotting(12, [c("apodrecimento", 4)])).toEqual({ heal: 0, damage: 12 });
    expect(applyRotting(12, [])).toEqual({ heal: 12, damage: 0 });
  });
  it("mesmo nome: vale o maior grau", () => {
    expect(mergeGrade(2, 1)).toBe(2);
    expect(mergeGrade(1, 3)).toBe(3);
    expect(mergeGrade(null, 2)).toBe(2);
  });
});

describe("checagens de morte", () => {
  it("três sucessos estabilizam e zeram a contagem", () => {
    let state = emptyDeathState();
    state = resolveDeathCheck(state, 12);
    state = resolveDeathCheck(state, 10);
    const final = resolveDeathCheck(state, 18);
    expect(final).toMatchObject({ stable: true, successes: 0, failures: 0, dead: false });
  });
  it("três falhas: morte; dano a 0 HP conta como falha", () => {
    let state = applyDeathResult(emptyDeathState(), false);
    state = deathFailureFromDamage(state);
    expect(state.failures).toBe(2);
    expect(resolveDeathCheck(state, 3)).toMatchObject({ dead: true });
  });
  it("PNs secundários não fazem checagens", () => {
    expect(followsDeathRules("player", false)).toBe(true);
    expect(followsDeathRules("npc", false)).toBe(false);
    expect(followsDeathRules("npc", true)).toBe(true);
  });
});
