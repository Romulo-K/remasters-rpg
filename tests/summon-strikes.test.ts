import { beforeEach, describe, expect, it } from "vitest";
import { buildStrikeItemData } from "../src/actions/summon";
import { normalizeSummonConfig, summonStrikes } from "../src/rules/summon";

beforeEach(() => {
  (globalThis as any).game = { i18n: { localize: (key: string) => key.split(".").pop(), format: (key: string) => key } };
});

describe("golpes do Aliado como armas gerenciadas", () => {
  it("Mordida aprimorada no Rank B: 3d8 Mortífero, corpo a corpo, sempre empunhada, sem peso", () => {
    const config = normalizeSummonConfig({ kind: "animal", principal: "mordida", traits: [{ id: "golpe-aprimorado", choice: "principal" }] });
    const [mordida] = summonStrikes(config, "B");
    const data = buildStrikeItemData(mordida);
    expect(data.type).toBe("weapon");
    expect(data.system.status).toBe("hand");
    expect(data.system.weight).toBe(0);
    expect(data.system.weapon.category).toBe("melee");
    expect(data.system.weapon.damage.base).toEqual({ dice: 3, die: "d8", type: "physical" });
    expect(data.system.weapon.traits).toEqual([{ id: "mortifero", value: 0 }]);
    expect(data.flags["remasters-rpg"].summonStrike).toEqual({ key: "mordida", role: "principal", index: 0 });
  });

  it("Arma Principal da Máquina: munição 10 preservada ao atualizar", () => {
    const config = normalizeSummonConfig({ kind: "machine" });
    const [arma] = summonStrikes(config, "D");
    const fresh = buildStrikeItemData(arma);
    expect(fresh.system.weapon.ammo).toEqual({ value: 10, max: 10 });
    expect(fresh.system.weapon.distance).toEqual({ effective: 10, max: 15 });
    const updated = buildStrikeItemData(arma, { system: { weapon: { ammo: { value: 4 } } } });
    expect(updated.system.weapon.ammo).toEqual({ value: 4, max: 10 });
  });
});
