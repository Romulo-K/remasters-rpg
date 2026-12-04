/** Várias restrições por habilidade (regra da casa, Etapa 11+). */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveCastingTime } from "../src/rules/ability-rules";
import {
  abilityRestrictionIds,
  calculateAbilityCost,
  normalizeAbilityData,
  restrictionAdvancesFor,
  sanitizeAbilityData
} from "../src/abilities/rules";

(globalThis as any).foundry = {
  utils: {
    mergeObject: (a: any, b: any) => ({ ...a, ...b })
  }
};
vi.mock("../src/abilities/category-links.js", () => ({ resolveAbilityCategories: (_item: any, ability: any) => ability.categories }));
const { transformItemSubmit } = await import("../src/sheets/item/submit");

const base = {
  castingTime: "auto",
  castingCost: "default",
  categories: [],
  // Destruição d4 (nível 2, máximo 6) e Distância.
  characteristics: [
    { id: "destruicao", level: 2 },
    { id: "distancia", level: 1 }
  ],
  enhancements: [],
  restrictions: { id: "simbolismo", description: "", advances: 0, advancesTarget: 0 },
  extraRestrictions: [
    { id: "exaustiva", description: "fica cansado", advances: 0, advancesTarget: 0 },
    { id: "lenta", description: "", advances: 0, advancesTarget: 1 }
  ]
};

describe("restrições adicionais", () => {
  it("cada restrição dá seus avanços à característica escolhida, e eles se somam", () => {
    const ability = sanitizeAbilityData(base);
    expect(ability.restrictions.advances).toBe(1); // Simbolismo: avanço 1
    expect(ability.extraRestrictions[0].advances).toBe(2); // Exaustiva: avanço 2
    expect(restrictionAdvancesFor(ability, 0)).toBe(3);
    expect(abilityRestrictionIds(ability)).toEqual(["simbolismo", "exaustiva", "lenta"]);
  });

  it("a soma dos avanços não passa do máximo da característica", () => {
    const ability = sanitizeAbilityData({
      ...base,
      characteristics: [{ id: "destruicao", level: 5 }],
      extraRestrictions: [{ id: "exaustiva", advances: 0, advancesTarget: 0 }]
    });
    // Destruição 5 de 6: sobra 1 passo; Simbolismo usa 1, a Exaustiva fica com 0.
    expect(restrictionAdvancesFor(ability, 0)).toBe(1);
    expect(ability.extraRestrictions[0].advances).toBe(0);
  });

  it("Lenta e Ritualística valem vindas de qualquer restrição", () => {
    const ability = sanitizeAbilityData(base);
    const casting = resolveCastingTime({ characteristics: ability.characteristics, restrictionIds: abilityRestrictionIds(ability) });
    expect(casting.actions).toBe(2); // 1 ação + Lenta
    const ritual = resolveCastingTime({ characteristics: [], restrictionIds: ["", "ritualistica"] });
    expect(ritual.id).toBe("scene");
  });

  it("restrições não mudam o custo em PC (o desconto vem pelos avanços)", () => {
    const without = calculateAbilityCost({ ...base, extraRestrictions: [] }).totalCost;
    expect(calculateAbilityCost(base).totalCost).toBe(without);
  });

  it("habilidades antigas sem a lista continuam válidas", () => {
    const legacy = normalizeAbilityData({ ...base, extraRestrictions: undefined });
    expect(legacy.extraRestrictions).toEqual([]);
  });

  it("o formulário envia as restrições adicionais por índice e elas são mescladas às existentes", () => {
    const item = { type: "ability", parent: null, system: { ability: base, tags: [] } };
    const expanded = {
      system: { ability: { extraRestrictions: { 0: { id: "nociva", advancesTarget: "0" }, 1: { description: "texto" } } } }
    };
    const out = transformItemSubmit(item, expanded);
    expect(out.system.ability.extraRestrictions.map((r: any) => r.id)).toEqual(["nociva", "lenta"]);
    expect(out.system.ability.extraRestrictions[0].description).toBe("fica cansado");
    expect(out.system.ability.extraRestrictions[1].description).toBe("texto");
  });

  it("a ficha tem o botão de adicionar e o de remover restrição", () => {
    const tpl = readFileSync(join(__dirname, "../templates/items/partials/ability.hbs"), "utf8");
    expect(tpl).toContain('data-action="ability-restriction-add"');
    expect(tpl).toContain('data-action="ability-restriction-remove"');
  });
});

describe("treinamentos adicionados", () => {
  it("cada treinamento personalizado tem botão de excluir ligado ao tratador", () => {
    const tpl = readFileSync(join(__dirname, "../templates/actors/partials/tabs/main.hbs"), "utf8");
    expect(tpl).toMatch(/{{#if this\.isCustom}}[\s\S]*data-action="remove-skill"[\s\S]*data-index="{{this\.customIndex}}"/);
    const listeners = readFileSync(join(__dirname, "../src/sheets/player/skills/listeners.ts"), "utf8");
    expect(listeners).toContain("[data-action='remove-skill']");
    expect(listeners).toContain("confirmDialog");
  });
});
