/**
 * Aliados (livro, Capítulo "Regras Gerais" → Aliados, págs. 135–146).
 *
 * Módulo puro (sem Foundry): origens, tipos, golpes, progressão por Rank e a lista de
 * características com custo em Pontos de Aliado (PA), requisitos e limites de compra.
 */
import { RANKS, RANK_BONUS_BY_RANK } from "../constants.js";
import type { WeaponTrait } from "./attacks.js";

export type Rank = (typeof RANKS)[number];
export type SummonOrigin = "advantage" | "ability";
export type SummonKind = "animal" | "humanoid" | "machine";
export type DamageTypeKey = "physical" | "elemental" | "mental" | "deteriorating";

export const SUMMON_ORIGINS: SummonOrigin[] = ["advantage", "ability"];
export const SUMMON_KINDS: SummonKind[] = ["animal", "humanoid", "machine"];

/** Orçamento inicial de PA por origem (Vantagem 6, Habilidade 4). */
export const ORIGIN_BASE_PA: Record<SummonOrigin, number> = { advantage: 6, ability: 4 };

/** Categorias de tamanho, da menor para a maior. */
export const SIZES = ["pequeno", "medio", "grande", "gigante", "tita"] as const;
export type SizeKey = (typeof SIZES)[number];

/** Sentidos especiais (Capítulo 5). */
export const SENSES = ["audicao-agucada", "faro-agucado", "ver-invisivel", "visao-escuro", "visao-sismica"] as const;
/** Locomoção Especial (característica). */
export const LOCOMOTIONS = ["cavar", "escalar", "nadar", "voar"] as const;
/** Deslocamento Especial (característica inicial do Animal): andar na água ou em paredes e teto. */
export const SPECIAL_MOVES = ["agua", "paredes"] as const;
export const DAMAGE_TYPES: DamageTypeKey[] = ["physical", "elemental", "mental", "deteriorating"];

/* ------------------------------------------------------------------ */
/* Golpes                                                               */
/* ------------------------------------------------------------------ */

export type StrikeSpec = {
  key: string;
  category: "melee" | "ranged";
  dice: number;
  die: "d4" | "d6" | "d8" | "d10" | "d12";
  type: DamageTypeKey;
  traits: WeaponTrait[];
  distance?: { effective: number; max: number };
  /** 0 = munição ilimitada. */
  ammo?: number;
};

export const STRIKES: Record<string, StrikeSpec> = {
  mordida: { key: "mordida", category: "melee", dice: 1, die: "d8", type: "physical", traits: [{ id: "mortifero", value: 0 }] },
  cauda: {
    key: "cauda",
    category: "melee",
    dice: 1,
    die: "d6",
    type: "physical",
    traits: [
      { id: "alcance", value: 1 },
      { id: "largo", value: 0 }
    ]
  },
  espinhos: { key: "espinhos", category: "ranged", dice: 2, die: "d6", type: "physical", traits: [], distance: { effective: 10, max: 15 }, ammo: 0 },
  garras: { key: "garras", category: "melee", dice: 1, die: "d6", type: "physical", traits: [{ id: "leve", value: 0 }] },
  soco: { key: "soco", category: "melee", dice: 1, die: "d6", type: "physical", traits: [{ id: "leve", value: 0 }] },
  "arma-principal": {
    key: "arma-principal",
    category: "ranged",
    dice: 2,
    die: "d8",
    type: "physical",
    traits: [{ id: "automatica", value: 0 }],
    distance: { effective: 10, max: 15 },
    ammo: 10
  },
  serra: { key: "serra", category: "melee", dice: 1, die: "d6", type: "physical", traits: [{ id: "mortifero", value: 0 }] },
  "adicional-corpo": { key: "adicional-corpo", category: "melee", dice: 1, die: "d6", type: "physical", traits: [] },
  "adicional-distancia": {
    key: "adicional-distancia",
    category: "ranged",
    dice: 2,
    die: "d6",
    type: "physical",
    traits: [],
    distance: { effective: 10, max: 15 },
    ammo: 0
  },
  drenar: { key: "drenar", category: "melee", dice: 2, die: "d6", type: "physical", traits: [] },
  atirar: { key: "atirar", category: "ranged", dice: 2, die: "d6", type: "physical", traits: [], distance: { effective: 15, max: 30 }, ammo: 0 },
  canhao: {
    key: "canhao",
    category: "ranged",
    dice: 2,
    die: "d10",
    type: "physical",
    traits: [{ id: "especial", value: 0, subtype: "bazuca" }],
    distance: { effective: 20, max: 40 },
    ammo: 0
  }
};

/* ------------------------------------------------------------------ */
/* Tipos                                                                */
/* ------------------------------------------------------------------ */

export type KindSpec = {
  hp: number;
  resistance: DamageTypeKey;
  sizes: SizeKey[];
  /** Treinamentos sempre treinados. */
  fixedSkills: string[];
  /** Quantos treinamentos à escolha (além dos fixos). */
  skillChoices: number;
  /** Lista restrita para a escolha (vazia = qualquer treinamento). */
  skillChoiceOptions: string[];
  principalOptions: string[];
  secondary: string;
  /** Características iniciais gratuitas (ids da lista de características). */
  freeTraits: string[];
};

export const KINDS: Record<SummonKind, KindSpec> = {
  animal: {
    hp: 20,
    resistance: "elemental",
    sizes: ["pequeno", "medio"],
    fixedSkills: ["sobrevivencia"],
    skillChoices: 1,
    skillChoiceOptions: ["atletismo", "acrobatismo"],
    principalOptions: ["mordida", "cauda", "espinhos"],
    secondary: "garras",
    freeTraits: []
  },
  humanoid: {
    hp: 20,
    resistance: "mental",
    sizes: ["medio"],
    fixedSkills: [],
    skillChoices: 4,
    skillChoiceOptions: [],
    principalOptions: [],
    secondary: "soco",
    freeTraits: ["consciencia-humana", "manuseio-equipamento"]
  },
  machine: {
    hp: 25,
    resistance: "physical",
    sizes: ["pequeno", "medio"],
    fixedSkills: ["tecnologia", "observar"],
    skillChoices: 1,
    skillChoiceOptions: [],
    principalOptions: ["arma-principal"],
    secondary: "serra",
    freeTraits: ["vida-artificial", "nucleo-recarregavel"]
  }
};

/* ------------------------------------------------------------------ */
/* Progressão por Rank                                                  */
/* ------------------------------------------------------------------ */

export const rankIndex = (rank: unknown) => Math.max(0, RANKS.indexOf(normalizeRank(rank)));
export const normalizeRank = (rank: unknown): Rank => {
  const text = String(rank ?? "D").toUpperCase();
  return (RANKS as readonly string[]).includes(text) ? (text as Rank) : "D";
};

/** Dados de dano extra para golpe principal e secundário (D 0, C 0, B +1, A +1, S +2). */
export const RANK_EXTRA_DICE: Record<Rank, number> = { D: 0, C: 0, B: 1, A: 1, S: 2 };

/** Distribuição inicial de atributos e pontos ganhos por Rank. */
export const BASE_ATTRIBUTE_ARRAY = [4, 3, 3, 2, 2, 1];
export const attributePointsForRank = (rank: unknown) => 2 * rankIndex(rank);

/* ------------------------------------------------------------------ */
/* Características                                                      */
/* ------------------------------------------------------------------ */

export type TraitGroup = "combat" | "resistance" | "mobility" | "utility" | "reiki" | "nature" | "starting";

export type TraitRequirement = {
  kinds?: SummonKind[];
  origins?: SummonOrigin[];
  minRank?: Rank;
  /** Todas estas características (ids). */
  traits?: string[];
  /** Basta uma destas condições (tipo, origem ou característica). */
  anyOf?: Array<{ kind?: SummonKind; origin?: SummonOrigin; trait?: string }>;
  /** Sentido especial exigido (inicial ou comprado). */
  sense?: string;
  /** Locomoção exigida (Voar etc.). */
  locomotion?: string;
  /** Tamanho mínimo. */
  minSize?: SizeKey;
};

export type TraitSpec = {
  id: string;
  group: TraitGroup;
  /** Custo em PA. Pode depender da escolha (Locomoção: Voar custa 2). */
  cost: number;
  costByChoice?: Record<string, number>;
  requirement?: TraitRequirement;
  /** Quantas vezes pode ser comprada (1 = compra única; 0 = sem limite). */
  max: number;
  /** Lista de escolhas; com `distinctChoice`, cada compra precisa de uma escolha diferente. */
  choices?: readonly string[];
  distinctChoice?: boolean;
  /** Gratuita (característica inicial) — não pode ser comprada. */
  startingOnly?: boolean;
};

const trait = (spec: TraitSpec) => spec;

export const SUMMON_TRAITS: TraitSpec[] = [
  // Combate
  trait({ id: "golpe-aprimorado", group: "combat", cost: 2, max: 0, choices: ["principal", "secundario", "adicional"], distinctChoice: true }),
  trait({ id: "golpe-adicional", group: "combat", cost: 1, max: 0, choices: ["corpo", "distancia"] }),
  trait({ id: "venenoso", group: "combat", cost: 2, max: 1, requirement: { kinds: ["animal"] } }),
  trait({
    id: "autodestruicao",
    group: "combat",
    cost: 1,
    max: 1,
    requirement: { anyOf: [{ kind: "machine" }, { trait: "ciborgue" }, { origin: "ability" }] }
  }),
  trait({ id: "alteracao-tamanho", group: "combat", cost: 2, max: 2 }),
  trait({ id: "sanguessuga", group: "combat", cost: 2, max: 1 }),
  // Resistência
  trait({ id: "resiliente", group: "resistance", cost: 2, max: 3, choices: DAMAGE_TYPES, distinctChoice: true }),
  trait({ id: "durao", group: "resistance", cost: 2, max: 1 }),
  trait({ id: "inquebravel", group: "resistance", cost: 1, max: 1, requirement: { origins: ["advantage"] } }),
  // Mobilidade
  trait({ id: "locomocao-especial", group: "mobility", cost: 1, costByChoice: { voar: 2 }, max: 2, choices: LOCOMOTIONS, distinctChoice: true }),
  trait({ id: "veloz", group: "mobility", cost: 1, max: 1 }),
  trait({ id: "montaria", group: "mobility", cost: 1, max: 1, requirement: { kinds: ["animal", "machine"], minSize: "medio" } }),
  trait({ id: "chamar-aliado", group: "mobility", cost: 1, max: 1, requirement: { origins: ["advantage"] } }),
  // Utilidade
  trait({ id: "compartilhar-sentidos", group: "utility", cost: 1, max: 1 }),
  trait({ id: "sentido-adicional", group: "utility", cost: 1, max: 2, choices: SENSES, distinctChoice: true }),
  trait({ id: "especialista", group: "utility", cost: 1, max: 1 }),
  trait({ id: "respiracao-especial", group: "utility", cost: 1, max: 1 }),
  trait({ id: "manuseio-equipamento", group: "utility", cost: 1, max: 1 }),
  trait({ id: "consciencia-humana", group: "utility", cost: 1, max: 1 }),
  trait({ id: "membros-extras", group: "utility", cost: 1, max: 1 }),
  trait({ id: "mimetismo-objeto", group: "utility", cost: 1, max: 1, requirement: { kinds: ["machine"] } }),
  trait({ id: "ciborgue", group: "utility", cost: 1, max: 1, requirement: { kinds: ["animal", "humanoid"] } }),
  trait({ id: "canalizador", group: "utility", cost: 1, max: 1, requirement: { origins: ["ability"] } }),
  trait({ id: "horda", group: "utility", cost: 2, max: 1, requirement: { origins: ["ability"] } }),
  trait({ id: "guardiao", group: "utility", cost: 1, max: 1 }),
  // Reiki
  trait({ id: "reiki-basico", group: "reiki", cost: 2, max: 1 }),
  trait({ id: "reiki-avancado", group: "reiki", cost: 2, max: 1, requirement: { traits: ["reiki-basico"], minRank: "C" } }),
  trait({ id: "reiki-mestre", group: "reiki", cost: 3, max: 1, requirement: { traits: ["reiki-avancado"], minRank: "A" } }),
  // Naturezas especiais
  trait({ id: "aberracao", group: "nature", cost: 2, max: 1, requirement: { kinds: ["animal"] } }),
  trait({
    id: "angelical",
    group: "nature",
    cost: 3,
    max: 1,
    requirement: { kinds: ["humanoid"], locomotion: "voar", traits: ["reiki-basico"] }
  }),
  trait({ id: "arma-senciente", group: "nature", cost: 2, max: 1 }),
  trait({ id: "arma-senciente-formas", group: "nature", cost: 1, max: 1, requirement: { traits: ["arma-senciente"] } }),
  trait({
    id: "demoniaco",
    group: "nature",
    cost: 3,
    max: 1,
    requirement: { kinds: ["humanoid"], sense: "visao-escuro", traits: ["reiki-basico"] }
  }),
  trait({ id: "dragao", group: "nature", cost: 3, max: 1, requirement: { kinds: ["animal"] } }),
  trait({ id: "fantasma", group: "nature", cost: 3, max: 1, requirement: { kinds: ["animal", "humanoid"] } }),
  trait({ id: "feerico", group: "nature", cost: 3, max: 1, requirement: { kinds: ["humanoid"] } }),
  trait({
    id: "mecha",
    group: "nature",
    cost: 3,
    max: 1,
    requirement: { kinds: ["machine"], traits: ["montaria"], minSize: "grande" }
  }),
  trait({ id: "morto-vivo", group: "nature", cost: 2, max: 1, requirement: { kinds: ["animal", "humanoid"] } }),
  trait({ id: "simbionte", group: "nature", cost: 3, max: 1 }),
  trait({ id: "slime", group: "nature", cost: 2, max: 1, requirement: { kinds: ["animal"] } }),
  trait({ id: "sombra", group: "nature", cost: 2, max: 1 }),
  // Iniciais (gratuitas, vêm do tipo; não compráveis)
  trait({ id: "vida-artificial", group: "starting", cost: 0, max: 1, startingOnly: true }),
  trait({ id: "nucleo-recarregavel", group: "starting", cost: 0, max: 1, startingOnly: true })
];

export const SUMMON_TRAIT_MAP = new Map(SUMMON_TRAITS.map((spec) => [spec.id, spec]));
export const PURCHASABLE_TRAITS = SUMMON_TRAITS.filter((spec) => !spec.startingOnly);

/* ------------------------------------------------------------------ */
/* Configuração do aliado (normalização)                                */
/* ------------------------------------------------------------------ */

export type PurchasedTrait = {
  id: string;
  choice?: string;
  /** Rank em que foi comprada (Durão conta a partir dele). */
  rank?: Rank;
};

export type SummonConfig = {
  origin: SummonOrigin;
  kind: SummonKind;
  size: SizeKey;
  startingSense: string;
  startingMove: string;
  principal: string;
  traits: PurchasedTrait[];
  paBonus: number;
};

const pickFrom = <T extends string>(value: unknown, options: readonly T[], fallback: T): T => {
  const text = String(value ?? "");
  return (options as readonly string[]).includes(text) ? (text as T) : fallback;
};

export const normalizePurchasedTraits = (raw: unknown): PurchasedTrait[] => {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw as Record<string, unknown>) : [];
  return list
    .map((entry: any) => ({
      id: String(entry?.id ?? "").trim(),
      choice: entry?.choice ? String(entry.choice) : undefined,
      rank: entry?.rank ? normalizeRank(entry.rank) : undefined
    }))
    .filter((entry) => SUMMON_TRAIT_MAP.has(entry.id) && !SUMMON_TRAIT_MAP.get(entry.id)?.startingOnly);
};

export const normalizeSummonConfig = (raw: any): SummonConfig => {
  const origin = pickFrom(raw?.origin, SUMMON_ORIGINS, "advantage");
  const kind = pickFrom(raw?.kind, SUMMON_KINDS, "animal");
  const spec = KINDS[kind];
  return {
    origin,
    kind,
    size: pickFrom(raw?.size, SIZES, spec.sizes.includes("medio") ? "medio" : spec.sizes[0]),
    startingSense: kind === "animal" ? pickFrom(raw?.startingSense, SENSES.filter((s) => s !== "ver-invisivel"), "faro-agucado") : "",
    startingMove: kind === "animal" ? pickFrom(raw?.startingMove, ["veloz", ...SPECIAL_MOVES], "veloz") : "",
    principal: spec.principalOptions.length ? pickFrom(raw?.principal, spec.principalOptions, spec.principalOptions[0]) : "",
    traits: normalizePurchasedTraits(raw?.traits),
    paBonus: Math.trunc(Number(raw?.paBonus) || 0)
  };
};

/* ------------------------------------------------------------------ */
/* Consultas                                                            */
/* ------------------------------------------------------------------ */

export const countTrait = (config: SummonConfig, id: string) => config.traits.filter((entry) => entry.id === id).length;
export const hasTrait = (config: SummonConfig, id: string) => countTrait(config, id) > 0 || KINDS[config.kind].freeTraits.includes(id);
export const traitChoices = (config: SummonConfig, id: string) =>
  config.traits.filter((entry) => entry.id === id && entry.choice).map((entry) => String(entry.choice));

/** Sentidos especiais: o inicial (Animal) + Sentido Adicional + Ver o Invisível da Aberração. */
export const summonSenses = (config: SummonConfig) => {
  const senses = new Set<string>();
  if (config.startingSense) senses.add(config.startingSense);
  for (const choice of traitChoices(config, "sentido-adicional")) senses.add(choice);
  if (hasTrait(config, "aberracao")) senses.add("ver-invisivel");
  return Array.from(senses);
};

/** Formas de locomoção: Locomoção Especial + Voo permanente (Dragão, Feérico). */
export const summonLocomotions = (config: SummonConfig) => {
  const list = new Set(traitChoices(config, "locomocao-especial"));
  if (hasTrait(config, "dragao") || hasTrait(config, "feerico")) list.add("voar");
  return Array.from(list);
};

/** Tamanhos permitidos: os do tipo, ampliados uma categoria por compra de Alteração de Tamanho. */
export const allowedSizes = (config: Pick<SummonConfig, "kind" | "traits">): SizeKey[] => {
  const base = KINDS[config.kind].sizes.map((size) => SIZES.indexOf(size));
  const steps = config.traits.filter((entry) => entry.id === "alteracao-tamanho").length;
  const min = Math.max(0, Math.min(...base) - steps);
  const max = Math.min(SIZES.length - 1, Math.max(...base) + steps);
  return SIZES.slice(min, max + 1) as SizeKey[];
};

export const traitCost = (id: string, choice?: string) => {
  const spec = SUMMON_TRAIT_MAP.get(id);
  if (!spec || spec.startingOnly) return 0;
  return choice && spec.costByChoice?.[choice] !== undefined ? spec.costByChoice[choice] : spec.cost;
};

/** Orçamento de PA: 6 (vantagem) ou 4 (habilidade) + 2 por Rank acima de D + ajuste. */
export const summonPaBudget = (origin: SummonOrigin, rank: unknown, bonus = 0) =>
  ORIGIN_BASE_PA[origin] + 2 * rankIndex(rank) + Math.trunc(Number(bonus) || 0);

export const summonPaSpent = (config: SummonConfig) =>
  config.traits.reduce((total, entry) => total + traitCost(entry.id, entry.choice), 0);

/**
 * HP máximo: ficha base do tipo + 10 por Rank acima de D + Durão (+5 por Rank desde a compra, contando ela)
 * + origem Vantagem (+4 a cada 2 evoluções do comandante) + ajuste.
 */
export const summonHpMax = (params: {
  config: SummonConfig;
  rank: unknown;
  commanderEvolutions?: number;
  bonus?: number;
}) => {
  const { config } = params;
  const current = rankIndex(params.rank);
  let hp = KINDS[config.kind].hp + 10 * current;
  const tough = config.traits.find((entry) => entry.id === "durao");
  if (tough) {
    const acquired = Math.min(current, rankIndex(tough.rank ?? params.rank));
    hp += 5 * (current - acquired + 1);
  }
  if (config.origin === "advantage") {
    hp += 4 * Math.floor(Math.max(0, Math.trunc(Number(params.commanderEvolutions) || 0)) / 2);
  }
  return Math.max(1, hp + Math.trunc(Number(params.bonus) || 0));
};

/** Resistências automáticas: a do tipo e as de Resiliente, todas iguais ao BR. */
export const summonResistances = (config: SummonConfig, rank: unknown): Record<DamageTypeKey, number> => {
  const br = RANK_BONUS_BY_RANK[normalizeRank(rank)];
  const result: Record<DamageTypeKey, number> = { physical: 0, elemental: 0, mental: 0, deteriorating: 0 };
  result[KINDS[config.kind].resistance] = br;
  for (const choice of traitChoices(config, "resiliente")) {
    if ((DAMAGE_TYPES as string[]).includes(choice)) result[choice as DamageTypeKey] = br;
  }
  return result;
};

/** Taxa de movimento: 5, ou 7 com Veloz (comprado ou inicial do Animal). */
export const summonMovement = (config: SummonConfig) =>
  hasTrait(config, "veloz") || config.startingMove === "veloz" ? 7 : 5;

/** Cargas de reiki: Básico 1, Avançado 2, Mestre 3. */
export const summonReikiCharges = (config: SummonConfig) => {
  if (hasTrait(config, "reiki-mestre")) return 3;
  if (hasTrait(config, "reiki-avancado")) return 2;
  if (hasTrait(config, "reiki-basico")) return 1;
  return 0;
};

/** Treinamentos fixos do tipo e quantos ficam à escolha (Especialista: +2). */
export const summonSkillRules = (config: SummonConfig) => {
  const spec = KINDS[config.kind];
  return {
    fixed: spec.fixedSkills,
    choices: spec.skillChoices + (hasTrait(config, "especialista") ? 2 : 0),
    choiceOptions: spec.skillChoiceOptions
  };
};

export type ResolvedStrike = StrikeSpec & { role: "principal" | "secundario" | "adicional" | "especial"; index: number };

/**
 * Golpes do aliado com os dados extras: Rank (principal e secundário, inclusive os adicionais, que contam
 * como secundários) e Golpe Aprimorado (+1 dado no golpe escolhido).
 */
export const summonStrikes = (config: SummonConfig, rank: unknown): ResolvedStrike[] => {
  const extra = RANK_EXTRA_DICE[normalizeRank(rank)];
  const improved = traitChoices(config, "golpe-aprimorado");
  const improvedCount = (role: string) => improved.filter((choice) => choice === role).length;
  const strikes: ResolvedStrike[] = [];
  const push = (key: string, role: ResolvedStrike["role"], index = 0, extraDice = 0) => {
    const spec = STRIKES[key];
    if (!spec) return;
    strikes.push({ ...spec, traits: spec.traits.map((t) => ({ ...t })), dice: spec.dice + extraDice, role, index });
  };

  const principalKey = config.principal || "";
  if (principalKey) push(principalKey, "principal", 0, extra + improvedCount("principal"));
  push(KINDS[config.kind].secondary, "secundario", 0, extra + improvedCount("secundario"));

  traitChoices(config, "golpe-adicional").forEach((choice, index) => {
    const key = choice === "distancia" ? "adicional-distancia" : "adicional-corpo";
    push(key, "adicional", index, extra + (index === 0 ? improvedCount("adicional") : 0));
  });
  if (hasTrait(config, "sanguessuga")) push("drenar", "especial");
  if (hasTrait(config, "aberracao")) push("atirar", "principal", 1, extra);
  if (hasTrait(config, "mecha")) push("canhao", "principal", 2, extra);
  return strikes;
};

/* ------------------------------------------------------------------ */
/* Validação                                                            */
/* ------------------------------------------------------------------ */

export type TraitIssue =
  | { code: "kind" | "origin" | "rank" | "traits" | "anyOf" | "sense" | "locomotion" | "size" | "max" | "choice" | "duplicateChoice" | "free"; detail?: string };

/** Problemas de uma compra (requisitos não cumpridos, limite, escolha repetida). Vazio = válida. */
export const traitIssues = (config: SummonConfig, rank: unknown, entry: PurchasedTrait, index = -1): TraitIssue[] => {
  const spec = SUMMON_TRAIT_MAP.get(entry.id);
  if (!spec) return [{ code: "max" }];
  const issues: TraitIssue[] = [];
  const req = spec.requirement ?? {};
  // Sem a própria compra, para requisitos de outras características.
  const others: SummonConfig = { ...config, traits: config.traits.filter((_, i) => i !== index) };

  if (KINDS[config.kind].freeTraits.includes(spec.id)) issues.push({ code: "free" });
  if (req.kinds && !req.kinds.includes(config.kind)) issues.push({ code: "kind", detail: req.kinds.join(",") });
  if (req.origins && !req.origins.includes(config.origin)) issues.push({ code: "origin", detail: req.origins.join(",") });
  if (req.minRank && rankIndex(rank) < rankIndex(req.minRank)) issues.push({ code: "rank", detail: req.minRank });
  for (const needed of req.traits ?? []) {
    if (!hasTrait(others, needed)) issues.push({ code: "traits", detail: needed });
  }
  if (req.anyOf) {
    const ok = req.anyOf.some(
      (option) =>
        (option.kind && option.kind === config.kind) ||
        (option.origin && option.origin === config.origin) ||
        (option.trait && hasTrait(others, option.trait))
    );
    if (!ok) issues.push({ code: "anyOf" });
  }
  if (req.sense && !summonSenses(others).includes(req.sense)) issues.push({ code: "sense", detail: req.sense });
  if (req.locomotion && !summonLocomotions(others).includes(req.locomotion)) issues.push({ code: "locomotion", detail: req.locomotion });
  if (req.minSize && SIZES.indexOf(config.size) < SIZES.indexOf(req.minSize)) issues.push({ code: "size", detail: req.minSize });

  const sameBefore = config.traits.filter((other, i) => other.id === spec.id && (index < 0 || i < index));
  if (spec.max > 0 && sameBefore.length >= spec.max) issues.push({ code: "max", detail: String(spec.max) });
  if (spec.choices?.length && !entry.choice) issues.push({ code: "choice" });
  if (spec.distinctChoice && entry.choice && sameBefore.some((other) => other.choice === entry.choice)) {
    issues.push({ code: "duplicateChoice", detail: entry.choice });
  }
  return issues;
};

/** Pode comprar agora? (mesmas regras, considerando a compra como a próxima da lista). */
export const canPurchaseTrait = (config: SummonConfig, rank: unknown, id: string, choice?: string) =>
  traitIssues({ ...config, traits: [...config.traits, { id, choice }] }, rank, { id, choice }, config.traits.length).filter(
    (issue) => issue.code !== "choice"
  );

/** Distribuição de atributos: 4,3,3,2,2,1 + 2 pontos por Rank acima de D, respeitando o máximo. */
export const summonAttributeCheck = (values: number[], rank: unknown, max = 10) => {
  const sorted = [...values].map((value) => Math.trunc(Number(value) || 0)).sort((a, b) => b - a);
  const total = sorted.reduce((sum, value) => sum + value, 0);
  const expected = BASE_ATTRIBUTE_ARRAY.reduce((sum, value) => sum + value, 0) + attributePointsForRank(rank);
  const overMax = sorted.some((value) => value > max);
  return { total, expected, remaining: expected - total, overMax, valid: total === expected && !overMax };
};
