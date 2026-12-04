import { describe, expect, it } from "vitest";
import {
  areaDamageMultiplier,
  conditionCategoryCost,
  conditionGradeRank,
  dayDurationReikiPenalty,
  enhancementIssues,
  enhancementSlots,
  manifestationCost,
  resolveAbilityFeatures,
  resolveCastingTime,
  resolveReikiPlan,
  restrictionAdvances
} from "../src/rules/ability-rules";
import { migrateAbilityItem } from "../src/migrations/ability-book";

describe("categoria Condição e Manifestação", () => {
  it("custos cumulativos da Condição: 3, 6, 12, 18", () => {
    expect([1, 2, 3, 4].map(conditionCategoryCost)).toEqual([3, 6, 12, 18]);
    expect(conditionGradeRank(3)).toBe("B");
  });
  it("Manifestação: Elemental 3 … Sólido Perfeito 21", () => {
    expect(manifestationCost("")).toBe(0);
    expect(manifestationCost("elemental")).toBe(3);
    expect(manifestationCost("solido-natural")).toBe(9);
    expect(manifestationCost("solido-perfeito")).toBe(21);
  });
});

describe("restrições", () => {
  it("avanços pela lista do livro; personalizada usa o valor manual (máx. 3)", () => {
    expect(restrictionAdvances("simbolismo", 0)).toBe(1);
    expect(restrictionAdvances("nociva", 0)).toBe(2);
    expect(restrictionAdvances("mortal", 0)).toBe(3);
    expect(restrictionAdvances("custom", 7)).toBe(3);
    expect(restrictionAdvances("", 2)).toBe(2);
  });
});

describe("tempo de conjuração", () => {
  it("padrão 1 ação; Área ou Alvos 2+ viram 2 ações", () => {
    expect(resolveCastingTime({ characteristics: [] }).id).toBe("1-action");
    expect(resolveCastingTime({ characteristics: [{ id: "area", level: 1 }] }).id).toBe("2-actions");
    expect(resolveCastingTime({ characteristics: [{ id: "alvos", level: 2 }] }).id).toBe("2-actions");
  });
  it("categoria com mais ações, Lenta e Ritualística", () => {
    expect(resolveCastingTime({ characteristics: [], categoryActions: [3] }).id).toBe("3-actions");
    expect(resolveCastingTime({ characteristics: [{ id: "area", level: 1 }], restrictionId: "lenta" }).id).toBe("3-actions");
    expect(resolveCastingTime({ characteristics: [], restrictionId: "ritualistica" }).id).toBe("scene");
  });
  it("Conjuração Reativa vira reação só com 1 ação; manual é respeitado", () => {
    expect(resolveCastingTime({ characteristics: [], enhancements: ["conjuracao-reativa"] }).id).toBe("reaction");
    expect(resolveCastingTime({ characteristics: [{ id: "area", level: 1 }], enhancements: ["conjuracao-reativa"] }).id).toBe("2-actions");
    expect(resolveCastingTime({ manual: "free", characteristics: [{ id: "area", level: 1 }] })).toMatchObject({ id: "free", automatic: false });
  });
});

describe("reiki ao conjurar", () => {
  it("padrão: 1 checagem CD 3; Dado Aprimorado CD 2; Destrutiva +1 checagem", () => {
    expect(resolveReikiPlan({ characteristics: [] })).toMatchObject({ checks: 1, charges: 0, lossThreshold: 3 });
    expect(resolveReikiPlan({ characteristics: [], enhancements: ["dado-reiki-aprimorado", "conjuracao-destrutiva"] })).toMatchObject({
      checks: 2,
      lossThreshold: 2
    });
  });
  it("Destruição com Duração (Cena)+ consome carga automaticamente", () => {
    expect(
      resolveReikiPlan({ characteristics: [{ id: "destruicao", level: 3 }, { id: "duracao", level: 2 }] })
    ).toMatchObject({ checks: 0, charges: 1, reason: "duration" });
  });
  it("custo em cargas e grátis", () => {
    expect(resolveReikiPlan({ castingCost: "charge", characteristics: [] })).toMatchObject({ checks: 0, charges: 1 });
    expect(resolveReikiPlan({ castingCost: "free", characteristics: [] })).toMatchObject({ checks: 0, charges: 0 });
    expect(resolveReikiPlan({ castingCost: "enhanced-check", characteristics: [] })).toMatchObject({ checks: 1 });
  });
});

describe("aprimoramentos", () => {
  it("1 espaço (2 com Conjurador Especialista)", () => {
    expect(enhancementSlots(false)).toBe(1);
    expect(enhancementSlots(true)).toBe(2);
  });
  it("aponta duplicados e requisitos", () => {
    const base = { characteristics: [], actorRank: "D", baseCastingActions: 2 };
    expect(enhancementIssues({ ...base, id: "perfuracao", index: 1, enhancements: ["perfuracao", "perfuracao"] })).toEqual([
      "duplicate",
      "needs-destruction"
    ]);
    expect(enhancementIssues({ ...base, id: "conjuracao-reativa", index: 0, enhancements: ["conjuracao-reativa"] })).toEqual([
      "rank",
      "casting-time"
    ]);
    expect(enhancementIssues({ ...base, id: "conjuracao-cuidadosa", index: 0, enhancements: ["conjuracao-cuidadosa"] })).toEqual([
      "needs-area"
    ]);
  });
});

describe("funções da habilidade", () => {
  it("Condição pede ataque e teste; Área não ataca", () => {
    const condition = resolveAbilityFeatures({ characteristics: [{ id: "distancia", level: 3 }], categories: ["condicao"] });
    expect(condition).toMatchObject({ canAttack: true, hasSecondary: true, isRanged: true });
    const area = resolveAbilityFeatures({ characteristics: [{ id: "destruicao", level: 2 }, { id: "area", level: 1 }], categories: [] });
    expect(area).toMatchObject({ canAttack: false, hasSecondary: true, hasDestruction: true });
  });
  it("dano em área pelo teste (Destrutiva: sucesso recebe dano total)", () => {
    expect(areaDamageMultiplier("critical-success")).toBe(0);
    expect(areaDamageMultiplier("success")).toBe(0.5);
    expect(areaDamageMultiplier("success", { destructive: true })).toBe(1);
    expect(areaDamageMultiplier("failure")).toBe(1);
    expect(areaDamageMultiplier("critical-failure")).toBe(2);
  });
  it("Duração Dia reduz 1 carga máxima sem acumular", () => {
    expect(dayDurationReikiPenalty([2, 4, 4])).toBe(1);
    expect(dayDurationReikiPenalty([2, 3])).toBe(0);
  });
});

describe("migração de habilidades", () => {
  it("converte a característica Condição em categoria e ajusta o alvo da restrição", () => {
    const result = migrateAbilityItem({
      type: "ability",
      system: {
        ability: {
          castingTime: "1-action",
          castingCost: "enhanced-check",
          characteristics: [
            { id: "condicao", level: 2 },
            { id: "destruicao", level: 3 }
          ],
          restrictions: { advances: 1, advancesTarget: 1 }
        }
      }
    });
    expect(result.conditionGrades).toEqual([2]);
    expect(result.updates["system.ability.characteristics"]).toEqual([{ id: "destruicao", level: 3 }]);
    expect(result.updates["system.ability.restrictions.advancesTarget"]).toBe(0);
    expect(result.updates["system.ability.castingTime"]).toBe("auto");
    expect(result.updates["system.ability.castingCost"]).toBe("default");
  });
});

import { calculateAbilityCost, sanitizeAbilityData } from "../src/abilities/rules";

describe("custo total da habilidade", () => {
  it("soma categorias, Condição pelo grau, Manifestação e características; aprimoramentos não custam PC", () => {
    const ability = {
      categories: [
        { category: "criacao", cost: 6, name: "Objetos Simples" },
        { category: "condicao", cost: 99, grade: 2, condition: "medo" }
      ],
      manifestation: "metalicos",
      characteristics: [{ id: "destruicao", level: 3 }],
      enhancements: [{ id: "perfuracao" }],
      restrictions: { id: "simbolismo", advances: 0, advancesTarget: 0 }
    };
    const result = calculateAbilityCost(ability);
    expect(result.breakdown.categories).toBe(12);
    expect(result.breakdown.manifestation).toBe(15);
    expect(result.breakdown.characteristics).toBe(9);
    expect(result.breakdown.enhancements).toBe(0);
    expect(result.totalCost).toBe(36);
    const sanitized = sanitizeAbilityData(ability);
    expect(sanitized.restrictions.advances).toBe(1);
    expect(sanitized.categories[1]).toMatchObject({ cost: 6, condition: "medo", grade: 2 });
  });
});
