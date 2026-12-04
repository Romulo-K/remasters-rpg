import {
  AUTO_ATTRIBUTE,
  defaultAttackAttribute,
  defaultDamageAttribute,
  hasTrait,
  normalizeDie,
  normalizeTraits,
  normalizeWeaponCategory,
  resolveConfiguredAttribute,
  traitValue,
  type DieStep,
  type WeaponCategory,
  type WeaponTrait
} from "./attacks.js";
import { normalizeDamageTypeKey, type DamageTypeKey } from "./damage.js";

export type WeaponBonus = { label: string; value: number };
export type WeaponDamageBonus = { formula: string; type: DamageTypeKey };

export type NormalizedWeapon = {
  category: WeaponCategory;
  traits: WeaponTrait[];
  improvised: boolean;
  grip: "one" | "two";
  hitAttribute: string;
  damageAttribute: string;
  resolvedHitAttribute: string;
  resolvedDamageAttribute: string;
  /** Atributos que o livro define para a categoria (usados quando "auto"). */
  defaultHitAttribute: string;
  defaultDamageAttribute: string;
  hitBonuses: WeaponBonus[];
  dice: number;
  die: DieStep;
  damageType: DamageTypeKey;
  damageBonuses: WeaponDamageBonus[];
  ammo: { value: number; max: number };
  usesAmmo: boolean;
  distance: { effective: number; max: number };
  piercing: number;
  light: boolean;
  energy: boolean;
};

const toInt = (value: unknown, fallback = 0) => {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
};

const toArray = (raw: unknown): any[] => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") return Object.values(raw as object);
  return [];
};

/** Lê `system.weapon` de um item (aceitando dados antigos) e resolve os padrões do livro. */
export const normalizeWeaponData = (rawWeapon: any): NormalizedWeapon => {
  const weapon = rawWeapon ?? {};
  const category = normalizeWeaponCategory(weapon.category);
  const traits = normalizeTraits(weapon.traits);
  const energy = hasTrait(traits, "energia");
  const hitAttribute = String(weapon.hit?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE;
  const damageAttribute = String(weapon.damage?.attribute ?? AUTO_ATTRIBUTE) || AUTO_ATTRIBUTE;
  const rawType = normalizeDamageTypeKey(weapon.damage?.base?.type ?? "physical");
  // Energia: dano elemental em vez de físico.
  const damageType: DamageTypeKey = energy && rawType === "physical" ? "elemental" : rawType;
  const ammoMax = Math.max(0, toInt(weapon.ammo?.max, 0));
  const ammoValue = Math.min(ammoMax, Math.max(0, toInt(weapon.ammo?.value, ammoMax)));

  const defaultHit = defaultAttackAttribute(category);
  const defaultDamage = defaultDamageAttribute(category, { energy });
  return {
    category,
    traits,
    defaultHitAttribute: defaultHit,
    defaultDamageAttribute: defaultDamage,
    improvised: Boolean(weapon.improvised),
    grip: weapon.grip === "two" ? "two" : "one",
    hitAttribute,
    damageAttribute,
    resolvedHitAttribute: resolveConfiguredAttribute(hitAttribute, defaultHit),
    resolvedDamageAttribute: resolveConfiguredAttribute(damageAttribute, defaultDamage),
    hitBonuses: toArray(weapon.hit?.bonuses).map((bonus: any) => ({
      label: String(bonus?.label ?? ""),
      value: toInt(bonus?.value, 0)
    })),
    dice: Math.max(0, toInt(weapon.damage?.base?.dice, 1)),
    die: normalizeDie(weapon.damage?.base?.die),
    damageType,
    damageBonuses: toArray(weapon.damage?.bonuses)
      .map((bonus: any) => ({ formula: String(bonus?.formula ?? "").trim(), type: normalizeDamageTypeKey(bonus?.type) }))
      .filter((bonus) => bonus.formula),
    ammo: { value: ammoValue, max: ammoMax },
    usesAmmo: ammoMax > 0 && category === "ranged",
    distance: {
      effective: Math.max(0, toInt(weapon.distance?.effective, 0)),
      max: Math.max(0, toInt(weapon.distance?.max, 0))
    },
    piercing: Math.max(0, traitValue(traits, "perfurante")),
    light: hasTrait(traits, "leve"),
    energy
  };
};
