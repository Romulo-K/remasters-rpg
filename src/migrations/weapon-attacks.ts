import { normalizeTraits, parseTraitText, type WeaponTrait } from "../rules/attacks.js";

const tagNames = (rawTags: unknown): string[] => {
  const list = Array.isArray(rawTags) ? rawTags : [];
  return list
    .map((tag: any) => (typeof tag === "string" ? tag : String(tag?.name ?? tag?.label ?? "")))
    .map((name) => name.trim())
    .filter(Boolean);
};

/**
 * Migração 3 (Etapa 3): armas passam a seguir o livro.
 * - Ataque: o antigo padrão "corpo" vira "auto" (Coordenação corpo a corpo, Agilidade a distância).
 * - Dano: o antigo padrão "none" vira "auto" (Corpo corpo a corpo, nada a distância).
 * - Traços escritos como tags ("Leve", "Perfurante 1") viram traços estruturados.
 * - Novos campos: traits, improvised, grip, distance, ammo.
 */
export const migrateWeaponItem = (source: any): Record<string, unknown> => {
  if (source?.type !== "weapon") return {};
  const weapon = source.system?.weapon ?? {};
  const updates: Record<string, unknown> = {};

  const hitAttr = String(weapon.hit?.attribute ?? "");
  if (!hitAttr || hitAttr === "corpo") updates["system.weapon.hit.attribute"] = "auto";
  const damageAttr = String(weapon.damage?.attribute ?? "");
  if (!damageAttr || damageAttr === "none") updates["system.weapon.damage.attribute"] = "auto";

  if (!Array.isArray(weapon.traits)) {
    const fromTags = tagNames(source.system?.tags)
      .map((name) => parseTraitText(name))
      .filter((trait): trait is WeaponTrait => Boolean(trait));
    updates["system.weapon.traits"] = normalizeTraits(fromTags);
  }
  if (typeof weapon.improvised !== "boolean") updates["system.weapon.improvised"] = false;
  if (weapon.grip !== "one" && weapon.grip !== "two") updates["system.weapon.grip"] = "one";
  if (!weapon.distance || typeof weapon.distance !== "object") updates["system.weapon.distance"] = { effective: 0, max: 0 };
  if (!weapon.ammo || typeof weapon.ammo !== "object") updates["system.weapon.ammo"] = { value: 0, max: 0 };
  return updates;
};
