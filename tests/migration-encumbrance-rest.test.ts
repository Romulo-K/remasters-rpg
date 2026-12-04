import { describe, expect, it } from "vitest";
import { migrateActorProgression } from "../src/migrations/actor-progression";
import { computeCarriedWeight, computeEffectiveMovement, resolveEncumbrance } from "../src/rules/encumbrance";
import { pauseHealing, restDiceCount } from "../src/rules/rest";

describe("migração da progressão", () => {
  it("ignora NPCs", () => {
    expect(migrateActorProgression({ type: "npc", system: {} })).toEqual({});
  });
  it("converte evoluções em texto e preserva valores digitados como ajuste", () => {
    const updates = migrateActorProgression({
      type: "player",
      system: {
        hp: { max: 50 },
        player: { advancements: { e1: "Força", e2: "" }, pc: { total: 60 }, reiki: { max: 5 } }
      }
    });
    expect(updates["system.player.advancements.e1"]).toEqual({ description: "Força", benefit: "", attrA: "", attrB: "" });
    expect(updates["system.hp.bonus"]).toBe(50 - 30); // 20 + 5×2
    expect(updates["system.player.pc.bonus"]).toBe(60 - 54); // 30 + 12×2
    expect(updates["system.player.reiki.bonus"]).toBe(5 - 3); // Rank D: BR 2 + 1
  });
  it("valores padrão antigos não viram ajuste", () => {
    const updates = migrateActorProgression({
      type: "player",
      system: { hp: { max: 20 }, player: { advancements: {}, pc: { total: 0 }, reiki: { max: 3 } } }
    });
    expect(updates["system.hp.bonus"]).toBe(0);
    expect(updates["system.player.pc.bonus"]).toBe(0);
    expect(updates["system.player.reiki.bonus"]).toBe(0);
  });
  it("não migra de novo quem já tem ajuste", () => {
    const updates = migrateActorProgression({
      type: "player",
      system: { hp: { max: 99, bonus: 4 }, player: { advancements: {}, pc: { bonus: 0 }, reiki: { bonus: 0 }, finalTouch: "", aspect: "", rest: { pausesUsed: 0 } } }
    });
    expect(updates).toEqual({});
  });
});

describe("carga", () => {
  it("itens largados não pesam e cinco itens de peso zero contam como 1", () => {
    expect(
      computeCarriedWeight([
        { weight: 2, quantity: 1 },
        { weight: 0, quantity: 6 },
        { weight: 3, quantity: 1, status: "dropped" }
      ])
    ).toBe(3);
  });
  it("Sobrecarregado acima da capacidade e imóvel com 5 ou mais acima", () => {
    expect(resolveEncumbrance(8, 8)).toEqual({ overloaded: false, immobile: false });
    expect(resolveEncumbrance(9, 8)).toEqual({ overloaded: true, immobile: false });
    expect(resolveEncumbrance(13, 8)).toEqual({ overloaded: true, immobile: true });
  });
  it("movimento efetivo", () => {
    expect(computeEffectiveMovement(5, { overloaded: true, immobile: false })).toBe(2);
    expect(computeEffectiveMovement(5, { overloaded: true, immobile: true })).toBe(0);
  });
});

describe("recuperação", () => {
  it("Descanso: d6s iguais ao Vigor, metade em local inseguro", () => {
    expect(restDiceCount(7, true)).toBe(7);
    expect(restDiceCount(7, false)).toBe(3);
  });
  it("Pausa: Vigor + BR", () => {
    expect(pauseHealing(6, 2)).toBe(8);
  });
});
