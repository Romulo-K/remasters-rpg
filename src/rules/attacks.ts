/**
 * Regras puras de ataque (livro, Cap. 6 — Ataques; Cap. 1 — Armas e Traços).
 * Sem APIs do Foundry: tudo aqui é testável isoladamente.
 */

export type WeaponCategory = "melee" | "ranged" | "thrown";
export type AttackCategory = WeaponCategory | "ability";

export const ATTRIBUTE_KEYS = ["corpo", "coordenacao", "agilidade", "atencao", "mente", "carisma"] as const;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

/** Valor especial: atributo definido automaticamente pela categoria do ataque. */
export const AUTO_ATTRIBUTE = "auto";
/** Valor especial para dano: soma o Bônus de Rank (traço Energia em arma corpo a corpo). */
export const RANK_BONUS_ATTRIBUTE = "rank";

export const normalizeWeaponCategory = (value: unknown): WeaponCategory => {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "ranged" || raw === "thrown") return raw;
  return "melee";
};

const isAttributeKey = (value: string): value is AttributeKey => (ATTRIBUTE_KEYS as readonly string[]).includes(value);

/**
 * Atributo de ataque por categoria:
 * - Corpo a corpo → Coordenação;
 * - A distância e arremesso → Agilidade;
 * - Habilidade → atributo de conjuração (Mente, ou Carisma com Conjurador Carismático).
 */
export const defaultAttackAttribute = (category: AttackCategory, castingAttribute: string = "mente"): AttributeKey => {
  if (category === "ability") return isAttributeKey(castingAttribute) ? castingAttribute : "mente";
  if (category === "melee") return "coordenacao";
  return "agilidade";
};

/**
 * Atributo somado ao dano por categoria:
 * - Corpo a corpo → Corpo (ou Bônus de Rank com o traço Energia);
 * - A distância e arremesso → nada;
 * - Habilidade → o mesmo atributo do ataque.
 */
export const defaultDamageAttribute = (
  category: AttackCategory,
  options: { energy?: boolean; castingAttribute?: string } = {}
): AttributeKey | typeof RANK_BONUS_ATTRIBUTE | "none" => {
  if (category === "ability") return defaultAttackAttribute("ability", options.castingAttribute);
  if (category === "melee") return options.energy ? RANK_BONUS_ATTRIBUTE : "corpo";
  return "none";
};

/** Resolve um atributo configurado ("auto", "none" ou um atributo) em um valor concreto. */
export const resolveConfiguredAttribute = <T extends string>(configured: unknown, fallback: T): T | AttributeKey | "none" => {
  const raw = String(configured ?? AUTO_ATTRIBUTE).trim().toLowerCase();
  if (!raw || raw === AUTO_ATTRIBUTE) return fallback;
  if (raw === "none") return "none";
  if (raw === RANK_BONUS_ATTRIBUTE) return RANK_BONUS_ATTRIBUTE as T;
  return isAttributeKey(raw) ? raw : fallback;
};

/* ------------------------------------------------------------------ */
/* Dados de dano                                                        */
/* ------------------------------------------------------------------ */

export const DIE_STEPS = ["d4", "d6", "d8", "d10", "d12"] as const;
export type DieStep = (typeof DIE_STEPS)[number];

export const normalizeDie = (value: unknown): DieStep => {
  const raw = String(value ?? "").trim().toLowerCase();
  return (DIE_STEPS as readonly string[]).includes(raw) ? (raw as DieStep) : "d6";
};

/** Eleva (ou reduz) um dado de dano em passos: d4 → d6 → d8 → d10 → d12 (limitado ao d12). */
export const stepDie = (die: unknown, steps = 1): DieStep => {
  const index = DIE_STEPS.indexOf(normalizeDie(die));
  const next = Math.min(DIE_STEPS.length - 1, Math.max(0, index + Math.trunc(steps)));
  return DIE_STEPS[next];
};

/* ------------------------------------------------------------------ */
/* Traços de armas                                                      */
/* ------------------------------------------------------------------ */

export const WEAPON_TRAITS = [
  "automatica",
  "aparar",
  "alcance",
  "assassino",
  "duas-maos",
  "energia",
  "especial",
  "largo",
  "leve",
  "mortifero",
  "oscilante",
  "perfurante",
  "versatil",
  "arremessavel"
] as const;
export type WeaponTraitId = (typeof WEAPON_TRAITS)[number];

/** Traços que carregam um número (Aparar 1, Alcance 2, Perfurante 1…). */
export const VALUED_TRAITS: ReadonlySet<WeaponTraitId> = new Set(["aparar", "alcance", "perfurante"]);

export const SPECIAL_SUBTYPES = [
  "arco",
  "bazuca",
  "bumerangue",
  "chicote",
  "escopeta",
  "escudo",
  "lanca-chamas",
  "soqueira"
] as const;

export type WeaponTrait = { id: WeaponTraitId; value: number; subtype?: string };

const stripAccents = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "");

const TRAIT_ALIASES: Record<string, WeaponTraitId> = {
  automatica: "automatica",
  automatic: "automatica",
  aparar: "aparar",
  parry: "aparar",
  alcance: "alcance",
  reach: "alcance",
  assassino: "assassino",
  assassin: "assassino",
  "duas maos": "duas-maos",
  "duas-maos": "duas-maos",
  "two hands": "duas-maos",
  "two-handed": "duas-maos",
  energia: "energia",
  energy: "energia",
  especial: "especial",
  special: "especial",
  largo: "largo",
  wide: "largo",
  leve: "leve",
  light: "leve",
  mortifero: "mortifero",
  deadly: "mortifero",
  oscilante: "oscilante",
  swinging: "oscilante",
  perfurante: "perfurante",
  piercing: "perfurante",
  versatil: "versatil",
  versatile: "versatil",
  arremessavel: "arremessavel",
  throwable: "arremessavel"
};

/** Converte um texto de traço ("Perfurante 1", "Duas Mãos") em um traço estruturado. */
export const parseTraitText = (text: unknown): WeaponTrait | null => {
  const raw = stripAccents(String(text ?? "").trim().toLowerCase());
  if (!raw) return null;
  const match = raw.match(/^(.*?)(?:\s+(-?\d+))?$/);
  const name = (match?.[1] ?? raw).trim();
  const id = TRAIT_ALIASES[name];
  if (!id) return null;
  const value = match?.[2] !== undefined ? Number(match[2]) : VALUED_TRAITS.has(id) ? 1 : 0;
  return { id, value: Number.isFinite(value) ? value : 0 };
};

/** Normaliza a lista de traços salva no item (aceita objetos, strings e entradas inválidas). */
export const normalizeTraits = (raw: unknown): WeaponTrait[] => {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw as object) : [];
  const result = new Map<WeaponTraitId, WeaponTrait>();
  for (const entry of list) {
    let trait: WeaponTrait | null = null;
    if (typeof entry === "string") {
      trait = parseTraitText(entry);
    } else if (entry && typeof entry === "object") {
      const id = String((entry as any).id ?? "").trim() as WeaponTraitId;
      if ((WEAPON_TRAITS as readonly string[]).includes(id)) {
        const value = Number((entry as any).value ?? 0);
        const subtype = String((entry as any).subtype ?? "").trim();
        trait = { id, value: Number.isFinite(value) ? Math.trunc(value) : 0, ...(subtype ? { subtype } : {}) };
      }
    }
    if (trait) result.set(trait.id, trait);
  }
  return Array.from(result.values());
};

export const hasTrait = (traits: WeaponTrait[], id: WeaponTraitId) => traits.some((trait) => trait.id === id);
export const traitValue = (traits: WeaponTrait[], id: WeaponTraitId) => traits.find((trait) => trait.id === id)?.value ?? 0;

/* ------------------------------------------------------------------ */
/* P.R.A — Penalidade por Repetir Ações                                 */
/* ------------------------------------------------------------------ */

export const PRA_PENALTY = -5;
export const LIGHT_PRA_REDUCTION = 1;

/**
 * Penalidade por repetir ataques no mesmo turno.
 * - A partir do 2º ataque do turno: −5 (fixo);
 * - Traço Leve reduz a penalidade em 1;
 * - Ataques de habilidade e reações não sofrem P.R.A.
 */
export const computePraPenalty = (params: {
  previousAttacks: number;
  category: AttackCategory;
  isReaction?: boolean;
  light?: boolean;
  extraReduction?: number;
}) => {
  const { previousAttacks, category, isReaction = false, light = false, extraReduction = 0 } = params;
  if (category === "ability" || isReaction) return 0;
  if (!(previousAttacks >= 1)) return 0;
  const reduction = (light ? LIGHT_PRA_REDUCTION : 0) + Math.max(0, Math.trunc(extraReduction));
  return Math.min(0, PRA_PENALTY + reduction);
};

/** Ataques de habilidade não contam para o P.R.A das outras categorias. */
export const countsTowardsPra = (category: AttackCategory) => category !== "ability";

/* ------------------------------------------------------------------ */
/* Modificadores situacionais de ataque                                 */
/* ------------------------------------------------------------------ */

export const BEYOND_EFFECTIVE_RANGE_PENALTY = -5;
export const OSCILLATING_BONUS = 2;
export const COVER_PENALTIES = { light: -2, moderate: -4, heavy: -6 } as const;
export const AUTOMATIC_AMMO_COST = 10;
export const AUTOMATIC_DAMAGE_BONUS = 2;
export const ASSASSIN_EXTRA_DIE = "1d4";
export const UNARMED_DAMAGE = { dice: 1, die: "d4" as DieStep };

/** Quantos usos do traço Automática cabem na munição atual (cada uso gasta 10). */
export const maxAutomaticUses = (ammo: number) => Math.max(0, Math.floor(Number(ammo || 0) / AUTOMATIC_AMMO_COST));

/** Dado da arma com os passos aplicáveis (Versátil com duas mãos, Mortífero em crítico, efeitos extras). */
export const resolveWeaponDie = (params: {
  die: unknown;
  traits: WeaponTrait[];
  twoHanded?: boolean;
  critical?: boolean;
  extraSteps?: number;
}) => {
  const { die, traits, twoHanded = false, critical = false, extraSteps = 0 } = params;
  let steps = Math.trunc(extraSteps);
  if (twoHanded && hasTrait(traits, "versatil")) steps += 1;
  if (critical && hasTrait(traits, "mortifero")) steps += 1;
  return stepDie(die, steps);
};

/** Bônus de estado de Aparar: não se acumula; vale o maior entre as armas empunhadas. */
export const computeParryBonus = (wieldedTraitLists: WeaponTrait[][]) =>
  wieldedTraitLists.reduce((best, traits) => Math.max(best, traitValue(traits, "aparar")), 0);
