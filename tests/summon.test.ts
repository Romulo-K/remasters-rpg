import { describe, expect, it } from "vitest";
import {
  allowedSizes,
  canPurchaseTrait,
  normalizeSummonConfig,
  summonAttributeCheck,
  summonHpMax,
  summonMovement,
  summonPaBudget,
  summonPaSpent,
  summonReikiCharges,
  summonResistances,
  summonSkillRules,
  summonStrikes,
  traitIssues
} from "../src/rules/summon";

describe("Aliados — exemplos do livro (págs. 145–146)", () => {
  it("Lobo de Caça (Vantagem, Rank D, Animal)", () => {
    const config = normalizeSummonConfig({
      origin: "advantage",
      kind: "animal",
      startingSense: "faro-agucado",
      startingMove: "veloz",
      principal: "mordida",
      traits: [
        { id: "golpe-aprimorado", choice: "principal" },
        { id: "resiliente", choice: "physical" },
        { id: "sentido-adicional", choice: "visao-escuro" },
        { id: "inquebravel" }
      ]
    });
    expect(summonPaSpent(config)).toBe(6);
    expect(summonPaBudget(config.origin, "D")).toBe(6);
    expect(summonHpMax({ config, rank: "D" })).toBe(20);
    expect(summonMovement(config)).toBe(7);
    expect(summonResistances(config, "D")).toMatchObject({ elemental: 2, physical: 2, mental: 0 });
    const [mordida, garras] = summonStrikes(config, "D");
    expect(mordida).toMatchObject({ key: "mordida", dice: 2, die: "d8", role: "principal" });
    expect(mordida.traits.map((t) => t.id)).toContain("mortifero");
    expect(garras).toMatchObject({ key: "garras", dice: 1, die: "d6", role: "secundario" });
    config.traits.forEach((entry, index) => expect(traitIssues(config, "D", entry, index)).toEqual([]));
  });

  it("Cavaleiro de Cartas (Evocação, Rank D, Humanoide)", () => {
    const config = normalizeSummonConfig({
      origin: "ability",
      kind: "humanoid",
      traits: [{ id: "canalizador" }, { id: "golpe-adicional", choice: "distancia" }, { id: "especialista" }, { id: "compartilhar-sentidos" }]
    });
    expect(summonPaSpent(config)).toBe(4);
    expect(summonPaBudget(config.origin, "D")).toBe(4);
    expect(summonHpMax({ config, rank: "D" })).toBe(20);
    expect(summonResistances(config, "D").mental).toBe(2);
    expect(summonSkillRules(config).choices).toBe(6);
    expect(summonStrikes(config, "D").map((s) => s.key)).toEqual(["soco", "adicional-distancia"]);
    config.traits.forEach((entry, index) => expect(traitIssues(config, "D", entry, index)).toEqual([]));
  });

  it("Drone Batedor (Vantagem, Rank C, Máquina)", () => {
    const config = normalizeSummonConfig({
      origin: "advantage",
      kind: "machine",
      traits: [
        { id: "locomocao-especial", choice: "voar" },
        { id: "reiki-basico" },
        { id: "compartilhar-sentidos" },
        { id: "sentido-adicional", choice: "visao-escuro" },
        { id: "mimetismo-objeto" },
        { id: "veloz" }
      ]
    });
    expect(summonPaSpent(config)).toBe(8);
    expect(summonPaBudget(config.origin, "C")).toBe(8);
    expect(summonHpMax({ config, rank: "C" })).toBe(35);
    expect(summonHpMax({ config, rank: "C", commanderEvolutions: 5 })).toBe(43);
    expect(summonReikiCharges(config)).toBe(1);
    expect(summonMovement(config)).toBe(7);
    expect(summonResistances(config, "C").physical).toBe(3);
    config.traits.forEach((entry, index) => expect(traitIssues(config, "C", entry, index)).toEqual([]));
  });
});

describe("Aliados — regras de construção", () => {
  it("dado extra por Rank vale para principal e secundário (B +1, S +2)", () => {
    const config = normalizeSummonConfig({ kind: "animal", principal: "mordida" });
    expect(summonStrikes(config, "B").map((s) => s.dice)).toEqual([2, 2]);
    expect(summonStrikes(config, "S").map((s) => s.dice)).toEqual([3, 3]);
  });

  it("requisitos: tipo, origem, Rank, outra característica, sentido e tamanho", () => {
    const humanoid = normalizeSummonConfig({ origin: "ability", kind: "humanoid" });
    expect(canPurchaseTrait(humanoid, "D", "venenoso").map((i) => i.code)).toEqual(["kind"]);
    expect(canPurchaseTrait(humanoid, "D", "inquebravel").map((i) => i.code)).toEqual(["origin"]);
    expect(canPurchaseTrait(humanoid, "D", "reiki-avancado").map((i) => i.code).sort()).toEqual(["rank", "traits"]);
    expect(canPurchaseTrait(humanoid, "D", "consciencia-humana").map((i) => i.code)).toEqual(["free"]);
    expect(canPurchaseTrait(humanoid, "D", "demoniaco").map((i) => i.code).sort()).toEqual(["sense", "traits"]);
    expect(canPurchaseTrait(humanoid, "D", "autodestruicao")).toEqual([]);
    const machine = normalizeSummonConfig({ origin: "advantage", kind: "machine", size: "medio", traits: [{ id: "montaria" }] });
    expect(canPurchaseTrait(machine, "D", "mecha").map((i) => i.code)).toEqual(["size"]);
    expect(canPurchaseTrait(machine, "D", "autodestruicao")).toEqual([]);
  });

  it("limites: compra única, repetível com escolhas diferentes", () => {
    const config = normalizeSummonConfig({
      kind: "animal",
      traits: [{ id: "veloz" }, { id: "resiliente", choice: "physical" }, { id: "golpe-aprimorado", choice: "principal" }]
    });
    expect(canPurchaseTrait(config, "D", "veloz").map((i) => i.code)).toEqual(["max"]);
    expect(canPurchaseTrait(config, "D", "resiliente", "physical").map((i) => i.code)).toEqual(["duplicateChoice"]);
    expect(canPurchaseTrait(config, "D", "resiliente", "mental")).toEqual([]);
    expect(canPurchaseTrait(config, "D", "golpe-aprimorado", "principal").map((i) => i.code)).toEqual(["duplicateChoice"]);
    expect(canPurchaseTrait(config, "D", "golpe-aprimorado", "secundario")).toEqual([]);
  });

  it("Locomoção Especial: Voar custa 2 PA", () => {
    const config = normalizeSummonConfig({ traits: [{ id: "locomocao-especial", choice: "voar" }, { id: "locomocao-especial", choice: "nadar" }] });
    expect(summonPaSpent(config)).toBe(3);
  });

  it("Durão: +5 HP por Rank desde a compra (contando ela), além dos +10 por Rank", () => {
    const config = normalizeSummonConfig({ kind: "animal", traits: [{ id: "durao", rank: "C" }] });
    expect(summonHpMax({ config, rank: "C" })).toBe(20 + 10 + 5);
    expect(summonHpMax({ config, rank: "A" })).toBe(20 + 30 + 15);
  });

  it("orçamento e atributos crescem 2 por Rank", () => {
    expect(summonPaBudget("ability", "S")).toBe(12);
    expect(summonAttributeCheck([4, 3, 3, 2, 2, 1], "D")).toMatchObject({ valid: true, remaining: 0 });
    expect(summonAttributeCheck([4, 3, 3, 2, 2, 1], "C")).toMatchObject({ valid: false, remaining: 2 });
    expect(summonAttributeCheck([11, 3, 3, 2, 2, 1], "S")).toMatchObject({ overMax: true });
  });

  it("Alteração de Tamanho amplia os tamanhos permitidos", () => {
    expect(allowedSizes(normalizeSummonConfig({ kind: "humanoid" }))).toEqual(["medio"]);
    expect(allowedSizes(normalizeSummonConfig({ kind: "humanoid", traits: [{ id: "alteracao-tamanho" }, { id: "alteracao-tamanho" }] }))).toEqual([
      "pequeno",
      "medio",
      "grande",
      "gigante"
    ]);
  });
});
