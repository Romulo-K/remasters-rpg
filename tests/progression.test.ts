import { describe, expect, it } from "vitest";
import {
  computeAllowances,
  computeAttributeIncreases,
  computePcTotal,
  computePlayerHpMax,
  computeReikiMax,
  evolutionCode,
  isAttributeMilestone,
  isTrainingMilestone,
  listAdvancements,
  normalizeAdvancement,
  rankFromEvolutions
} from "../src/rules/progression";

const evo = (benefit = "", attrA = "", attrB = "") => ({ description: "", benefit, attrA, attrB }) as any;
const evos = (n: number, factory = () => evo()) => Array.from({ length: n }, factory);

describe("rank por evoluções (tabela de Progressão)", () => {
  it("D 0–4, C 5–8, B 9–12, A 13–16, S 17+", () => {
    expect([0, 4, 5, 8, 9, 12, 13, 16, 17, 30].map((n) => rankFromEvolutions(n).rank)).toEqual([
      "D", "D", "C", "C", "B", "B", "A", "A", "S", "S"
    ]);
  });
  it("bônus de rank", () => {
    expect([0, 5, 9, 13, 17].map((n) => rankFromEvolutions(n).bonus)).toEqual([2, 3, 4, 5, 6]);
  });
  it("siglas das evoluções", () => {
    expect([1, 4, 5, 9, 16, 17, 20].map(evolutionCode)).toEqual(["D1", "D4", "C1", "B1", "A4", "S1", "S4"]);
  });
});

describe("marcos de evolução", () => {
  it("aumento de atributo a cada 4 evoluções e, no Rank S, a cada 3", () => {
    const milestones = Array.from({ length: 25 }, (_, i) => i + 1).filter(isAttributeMilestone);
    expect(milestones).toEqual([4, 8, 12, 16, 19, 22, 25]);
  });
  it("treinamento novo a cada 4 evoluções até o Rank A", () => {
    const milestones = Array.from({ length: 25 }, (_, i) => i + 1).filter(isTrainingMilestone);
    expect(milestones).toEqual([4, 8, 12, 16]);
  });
  it("aumentos só contam nos marcos e em dois atributos diferentes", () => {
    const list = [evo("", "corpo"), evo(), evo(), evo("", "corpo", "mente"), evo(), evo(), evo(), evo("", "mente", "mente")];
    const increases = computeAttributeIncreases(list);
    expect(increases.corpo).toBe(1);
    expect(increases.mente).toBe(2);
  });
});

describe("estatísticas calculadas", () => {
  it("HP: 20 + 5 por evolução + 10 por escolha de HP + 15 dos Toques Finais", () => {
    expect(computePlayerHpMax({ advancements: [], finalTouch: "", bonus: 0 })).toBe(20);
    expect(computePlayerHpMax({ advancements: [], finalTouch: "hp", bonus: 0 })).toBe(35);
    expect(computePlayerHpMax({ advancements: [evo("hp"), evo("feat")], finalTouch: "", bonus: 0 })).toBe(40);
  });
  it("PC: 30 + 12 por evolução", () => {
    expect(computePcTotal(0, 0)).toBe(30);
    expect(computePcTotal(2, 0)).toBe(54);
  });
  it("Cargas de Reiki = BR + 1", () => {
    expect([2, 3, 4, 5, 6].map((br) => computeReikiMax(br, 0))).toEqual([3, 4, 5, 6, 7]);
  });
  it("concessões de treinamentos, vantagens e aprimoramentos", () => {
    const list = [evo("feat"), evo("enhancement"), evo("hp"), evo("feat")];
    expect(computeAllowances(list, "feat")).toEqual({ trainings: 5, feats: 3, enhancements: 1 });
  });
});

describe("normalização de evoluções antigas", () => {
  it("texto vira objeto", () => {
    expect(normalizeAdvancement("Ganhei força")).toEqual({ description: "Ganhei força", benefit: "", attrA: "", attrB: "" });
  });
  it("lista em ordem numérica", () => {
    expect(listAdvancements({ e10: "b", e2: "a" }).map((e) => e.key)).toEqual(["e2", "e10"]);
  });
});
