import { beforeEach, describe, expect, it } from "vitest";
import { preparePnData, prepareSummonData, readCommander, resolveSummonRank } from "../src/actors/prepare";

beforeEach(() => {
  (globalThis as any).game = { i18n: { localize: (key: string) => key, format: (key: string) => key } };
});

const wolfSystem = () => ({
  rank: { value: "S" },
  hp: { value: 20, max: 1, bonus: 0 },
  resistance: { physical: 1, elemental: 0, mental: 0, deteriorating: 0 },
  movement: { rate: 5 },
  attributes: { corpo: { value: 4 }, agilidade: { value: 3 }, atencao: { value: 3 }, coordenacao: { value: 2 }, mente: { value: 2 }, carisma: { value: 1 } },
  player: { skills: { sobrevivencia: { trained: false }, atletismo: { trained: true } }, reiki: { current: 5, bonus: 0 } },
  summon: {
    origin: "advantage",
    kind: "animal",
    startingSense: "faro-agucado",
    startingMove: "veloz",
    principal: "mordida",
    traits: [{ id: "resiliente", choice: "physical" }, { id: "reiki-basico" }]
  }
});

describe("preparação do Aliado", () => {
  it("Rank vem do comandante (PJ: pelas evoluções salvas)", () => {
    const commander = readCommander({
      id: "pj1",
      name: "Herói",
      type: "player",
      _source: { system: { player: { advancements: { a: { id: "a" }, b: { id: "b" }, c: { id: "c" }, d: { id: "d" }, e: { id: "e" } } } } }
    });
    expect(commander?.evolutions).toBe(5);
    expect(commander?.rank).toBe("C");
    expect(resolveSummonRank({ rank: { value: "S" } }, commander)).toBe("C");
    expect(resolveSummonRank({ rank: { value: "B" } }, null)).toBe("B");
  });

  it("aplica ficha base, resistências (sem duplicar o ajuste), movimento, treinamentos fixos e reiki", () => {
    const system: any = wolfSystem();
    const commander = { id: "pj1", name: "Herói", rank: "C" as const, evolutions: 5, type: "player" };
    const computed = prepareSummonData(system, "C", commander);
    // 20 (Animal) + 10 (Rank C) + origem Vantagem: +4 a cada 2 evoluções do comandante (5 evoluções → 2 × 4 = 8)
    expect(system.hp.max).toBe(20 + 10 + 8);
    expect(system.resistanceAuto).toMatchObject({ elemental: 3, physical: 3 });
    expect(system.resistance.physical).toBe(1 + 3);
    expect(system.resistance.elemental).toBe(3);
    expect(system.movement.rate).toBe(7);
    expect(system.player.skills.sobrevivencia.trained).toBe(true);
    expect(system.player.reiki.max).toBe(1);
    expect(system.player.reiki.current).toBe(1);
    expect(computed.pa).toEqual({ budget: 8, spent: 4, remaining: 4 });
    expect(computed.skills.chosen).toBe(1);
    expect(computed.attributes.expected).toBe(17);
  });
});

describe("preparação do PN", () => {
  it("Cargas de Reiki = BR + 1 + ajuste, menos a penalidade de Duração (Dia)", () => {
    const system: any = { player: { reiki: { current: 9, bonus: 1 } } };
    preparePnData(system, 3, 1);
    expect(system.player.reiki.max).toBe(3 + 1 + 1 - 1);
    expect(system.player.reiki.current).toBe(4);
  });
});
