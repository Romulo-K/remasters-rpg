import { describe, expect, it } from "vitest";
import {
  computeParryBonus,
  computePraPenalty,
  defaultAttackAttribute,
  defaultDamageAttribute,
  maxAutomaticUses,
  normalizeTraits,
  parseTraitText,
  resolveConfiguredAttribute,
  resolveWeaponDie,
  stepDie
} from "../src/rules/attacks";
import { computeDamageApplication, computeSoak, groupDamageParts, scaleDamageParts } from "../src/rules/damage";

describe("atributos de ataque e dano", () => {
  it("corpo a corpo usa Coordenação no ataque e Corpo no dano", () => {
    expect(defaultAttackAttribute("melee")).toBe("coordenacao");
    expect(defaultDamageAttribute("melee")).toBe("corpo");
  });
  it("Energia em corpo a corpo soma BR ao dano", () => {
    expect(defaultDamageAttribute("melee", { energy: true })).toBe("rank");
  });
  it("a distância e arremesso usam Agilidade e não somam dano", () => {
    expect(defaultAttackAttribute("ranged")).toBe("agilidade");
    expect(defaultAttackAttribute("thrown")).toBe("agilidade");
    expect(defaultDamageAttribute("ranged")).toBe("none");
  });
  it("habilidade usa o atributo de conjuração no ataque e no dano", () => {
    expect(defaultAttackAttribute("ability", "carisma")).toBe("carisma");
    expect(defaultDamageAttribute("ability", { castingAttribute: "mente" })).toBe("mente");
  });
  it("respeita sobrescrita manual", () => {
    expect(resolveConfiguredAttribute("auto", "coordenacao")).toBe("coordenacao");
    expect(resolveConfiguredAttribute("corpo", "coordenacao")).toBe("corpo");
    expect(resolveConfiguredAttribute("none", "corpo")).toBe("none");
  });
});

describe("dados e traços", () => {
  it("eleva dados em passos até d12", () => {
    expect(stepDie("d6")).toBe("d8");
    expect(stepDie("d12")).toBe("d12");
    expect(stepDie("d6", 2)).toBe("d10");
  });
  it("Katana (d6, Versátil, Mortífero): duas mãos d8, crítico d10", () => {
    const traits = normalizeTraits(["Assassino", "Mortífero", "Versátil"]);
    expect(resolveWeaponDie({ die: "d6", traits, twoHanded: true })).toBe("d8");
    expect(resolveWeaponDie({ die: "d6", traits, twoHanded: true, critical: true })).toBe("d10");
  });
  it("interpreta traços com valor", () => {
    expect(parseTraitText("Perfurante 2")).toEqual({ id: "perfurante", value: 2 });
    expect(parseTraitText("Duas Mãos")).toEqual({ id: "duas-maos", value: 0 });
    expect(parseTraitText("Aparar")).toEqual({ id: "aparar", value: 1 });
    expect(parseTraitText("qualquer")).toBeNull();
  });
  it("Aparar não acumula: usa o maior", () => {
    expect(computeParryBonus([normalizeTraits(["Aparar 1"]), normalizeTraits(["Aparar 2"])])).toBe(2);
  });
  it("Automática: um uso a cada 10 munições", () => {
    expect(maxAutomaticUses(40)).toBe(4);
    expect(maxAutomaticUses(9)).toBe(0);
  });
});

describe("P.R.A", () => {
  it("primeiro ataque sem penalidade, depois −5 fixo", () => {
    expect(computePraPenalty({ previousAttacks: 0, category: "melee" })).toBe(0);
    expect(computePraPenalty({ previousAttacks: 1, category: "melee" })).toBe(-5);
    expect(computePraPenalty({ previousAttacks: 3, category: "ranged" })).toBe(-5);
  });
  it("Leve reduz em 1; habilidade e reação não sofrem", () => {
    expect(computePraPenalty({ previousAttacks: 1, category: "melee", light: true })).toBe(-4);
    expect(computePraPenalty({ previousAttacks: 2, category: "ability" })).toBe(0);
    expect(computePraPenalty({ previousAttacks: 2, category: "melee", isReaction: true })).toBe(0);
  });
});

describe("aplicação de dano", () => {
  it("agrupa e escala por tipo", () => {
    const grouped = groupDamageParts([
      { type: "physical", amount: 5 },
      { type: "physical", amount: 3 },
      { type: "elemental", amount: 4 }
    ]);
    expect(grouped).toEqual([
      { type: "physical", amount: 8 },
      { type: "elemental", amount: 4 }
    ]);
    expect(scaleDamageParts(grouped, 0.5)).toEqual([
      { type: "physical", amount: 4 },
      { type: "elemental", amount: 2 }
    ]);
  });
  it("subtrai resistência por tipo; dano sem tipo não é reduzido", () => {
    const result = computeDamageApplication({
      parts: [
        { type: "physical", amount: 8 },
        { type: "elemental", amount: 3 },
        { type: "none", amount: 2 }
      ],
      resistances: { physical: 3, elemental: 5, none: 10 },
      hp: 20
    });
    expect(result.byType.map((entry) => entry.final)).toEqual([5, 0, 2]);
    expect(result.hpAfter).toBe(13);
  });
  it("Perfurante ignora parte da resistência", () => {
    const result = computeDamageApplication({
      parts: [{ type: "physical", amount: 6 }],
      resistances: { physical: 3 },
      piercing: 2,
      hp: 10
    });
    expect(result.byType[0]).toMatchObject({ resistance: 1, ignored: 2, final: 5 });
  });
  it("crítico dobra antes da resistência; HP temporário absorve primeiro; Absorver 2×BR", () => {
    const result = computeDamageApplication({
      parts: [{ type: "physical", amount: 8 }],
      multiplier: 2,
      resistances: { physical: 2 },
      soak: computeSoak(3),
      tempHp: 5,
      hp: 20
    });
    expect(result.afterResistance).toBe(14);
    expect(result.soak).toBe(6);
    expect(result.absorbedByTemp).toBe(5);
    expect(result.hpDamage).toBe(3);
    expect(result.hpAfter).toBe(17);
    expect(result.tempAfter).toBe(0);
  });
  it("HP não fica negativo", () => {
    expect(computeDamageApplication({ parts: [{ type: "none", amount: 50 }], hp: 7 }).hpAfter).toBe(0);
  });
});

import { migrateWeaponItem } from "../src/migrations/weapon-attacks";
import { normalizeWeaponData } from "../src/rules/weapon-data";

describe("migração e dados de arma", () => {
  it("converte padrões antigos e tags em traços", () => {
    const updates = migrateWeaponItem({
      type: "weapon",
      system: {
        tags: [{ name: "Leve" }, "Perfurante 2", { name: "custom" }],
        weapon: { hit: { attribute: "corpo" }, damage: { attribute: "none" } }
      }
    });
    expect(updates["system.weapon.hit.attribute"]).toBe("auto");
    expect(updates["system.weapon.damage.attribute"]).toBe("auto");
    expect(updates["system.weapon.traits"]).toEqual([
      { id: "leve", value: 0 },
      { id: "perfurante", value: 2 }
    ]);
  });
  it("preserva escolhas manuais", () => {
    const updates = migrateWeaponItem({
      type: "weapon",
      system: { weapon: { hit: { attribute: "agilidade" }, damage: { attribute: "corpo" }, traits: [] } }
    });
    expect(updates["system.weapon.hit.attribute"]).toBeUndefined();
    expect(updates["system.weapon.damage.attribute"]).toBeUndefined();
  });
  it("ignora itens que não são armas", () => {
    expect(migrateWeaponItem({ type: "item", system: {} })).toEqual({});
  });
  it("Espada de Energia: dano elemental + BR; pistola a distância sem atributo no dano", () => {
    const sword = normalizeWeaponData({ category: "melee", traits: [{ id: "energia" }], damage: { base: { type: "physical" } } });
    expect(sword.damageType).toBe("elemental");
    expect(sword.resolvedDamageAttribute).toBe("rank");
    expect(sword.resolvedHitAttribute).toBe("coordenacao");
    const pistol = normalizeWeaponData({ category: "ranged", ammo: { value: 10, max: 10 } });
    expect(pistol.resolvedHitAttribute).toBe("agilidade");
    expect(pistol.resolvedDamageAttribute).toBe("none");
    expect(pistol.usesAmmo).toBe(true);
  });
});
