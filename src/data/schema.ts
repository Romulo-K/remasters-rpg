/**
 * Esquemas dos dados do sistema (substituem o template.json).
 *
 * Os campos são tolerantes de propósito: um valor estranho vindo de mundos antigos (texto em campo
 * numérico, lista guardada como objeto…) é convertido para o padrão em vez de invalidar o documento.
 * Um documento inválido some do mundo no Foundry v12+, por isso nenhum campo aqui recusa dados.
 *
 * As funções recebem uma "fábrica" de campos para poderem ser testadas sem o Foundry.
 */

export type FieldFactory = {
  number: (initial: number) => any;
  string: (initial: string) => any;
  html: () => any;
  boolean: (initial: boolean) => any;
  /** Valor livre (lista, objeto ou texto), normalizado pelo código que o lê. Atualizado sempre inteiro. */
  any: (initial: unknown) => any;
  /** Objeto-mapa (chave → valor): aceita atualização por chave e remoção com "-=chave". */
  object: () => any;
  schema: (fields: Record<string, any>) => any;
};

const ATTRIBUTE_KEYS = ["corpo", "coordenacao", "agilidade", "atencao", "mente", "carisma"] as const;

const SKILLS: Array<[string, string]> = [
  ["acrobatismo", "agilidade"],
  ["atletismo", "corpo"],
  ["malandragem", "mente"],
  ["dirigir", "atencao"],
  ["enganar", "carisma"],
  ["furtividade", "agilidade"],
  ["historia", "mente"],
  ["intimidar", "carisma"],
  ["medicina", "mente"],
  ["observar", "atencao"],
  ["oficios", "mente"],
  ["persuadir", "carisma"],
  ["sobrevivencia", "atencao"],
  ["reiki", "mente"],
  ["tecnologia", "mente"]
];

/* ------------------------------------------------------------------ */
/* Atores                                                               */
/* ------------------------------------------------------------------ */

export const commonActorSchema = (f: FieldFactory) => ({
  hp: f.schema({ value: f.number(20), max: f.number(20), temp: f.number(0), bonus: f.number(0) }),
  attributes: f.schema(Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, f.schema({ value: f.number(1) })]))),
  rank: f.schema({ value: f.string("D"), bonus: f.number(2) }),
  derived: f.schema({
    reflexo: f.number(0),
    vigor: f.number(0),
    determinacao: f.number(0),
    iniciativa: f.number(0),
    modifiers: f.schema({ reflexo: f.number(0), vigor: f.number(0), determinacao: f.number(0), iniciativa: f.number(0) })
  }),
  movement: f.schema({ rate: f.number(5) }),
  defense: f.schema({ value: f.number(0), calculated: f.number(0), parry: f.number(0) }),
  resistance: f.schema({ physical: f.number(0), elemental: f.number(0), mental: f.number(0), deteriorating: f.number(0) }),
  ignoreEncumbrance: f.boolean(false),
  death: f.schema({ successes: f.number(0), failures: f.number(0), stable: f.boolean(false), dead: f.boolean(false) }),
  relevant: f.boolean(false)
});

const skillSchema = (f: FieldFactory, attribute: string, withSpecialization = false) =>
  f.schema({
    trained: f.boolean(false),
    attribute: f.string(attribute),
    bonus: f.number(0),
    label: f.string(""),
    ...(withSpecialization ? { specialization: f.string("") } : {})
  });

export const playerActorSchema = (f: FieldFactory) => ({
  ...commonActorSchema(f),
  player: f.schema({
    protagonismPoints: f.number(1),
    progression: f.schema({ advancementCount: f.number(0), nextRankAt: f.number(5) }),
    personal: f.schema({
      appearance: f.schema({
        description: f.html(),
        pronouns: f.string(""),
        species: f.string(""),
        height: f.string(""),
        weight: f.string("")
      }),
      history: f.schema({ description: f.html(), age: f.string(""), origin: f.string("") }),
      personality: f.schema({ likes: f.string(""), dislikes: f.string(""), catchphrase: f.string("") }),
      notes: f.schema({ campaign: f.html(), allies: f.html(), enemies: f.html(), places: f.html() })
    }),
    skills: f.schema({
      ...Object.fromEntries(SKILLS.map(([key, attribute]) => [key, skillSchema(f, attribute, key === "oficios")])),
      custom: f.any([])
    }),
    advancements: f.object(),
    reiki: f.schema({ current: f.number(3), max: f.number(3), bonus: f.number(0) }),
    credits: f.number(40),
    pc: f.schema({ total: f.number(30), bonus: f.number(0) }),
    casting: f.schema({ attribute: f.string("mente") }),
    finalTouch: f.string(""),
    aspect: f.string(""),
    rest: f.schema({ pausesUsed: f.number(0) })
  })
});

/**
 * Dados de personagem compartilhados por PN e Aliado (treinamentos, Reiki, conjuração, créditos, descanso).
 * Ficam no mesmo caminho do PJ (system.player.*) para que testes, ataques, habilidades e inventário
 * funcionem igual nos três tipos. O que é exclusivo do PJ (Protagonismo, evoluções, Toques Finais) não entra.
 */
const sharedCharacterSchema = (f: FieldFactory) =>
  f.schema({
    skills: f.schema({
      ...Object.fromEntries(SKILLS.map(([key, attribute]) => [key, skillSchema(f, attribute, key === "oficios")])),
      custom: f.any([])
    }),
    reiki: f.schema({ current: f.number(0), max: f.number(0), bonus: f.number(0) }),
    credits: f.number(0),
    pc: f.schema({ total: f.number(0), bonus: f.number(0) }),
    casting: f.schema({ attribute: f.string("mente") }),
    rest: f.schema({ pausesUsed: f.number(0) })
  });

/** Personagem do Narrador: números de personagem + anotações do Narrador (o livro não traz regras próprias de PN). */
export const npcActorSchema = (f: FieldFactory) => ({
  ...commonActorSchema(f),
  player: sharedCharacterSchema(f),
  npc: f.schema({ description: f.html(), notes: f.html() })
});

/** Aliado (livro, págs. 135–146): origem, tipo, características compradas com PA e comandante. */
export const summonActorSchema = (f: FieldFactory) => ({
  ...commonActorSchema(f),
  player: sharedCharacterSchema(f),
  summon: f.schema({
    origin: f.string("advantage"),
    kind: f.string("animal"),
    size: f.string("medio"),
    startingSense: f.string("faro-agucado"),
    startingMove: f.string("veloz"),
    principal: f.string("mordida"),
    traits: f.any([]),
    paBonus: f.number(0),
    commander: f.string(""),
    evoked: f.boolean(true),
    description: f.html(),
    personality: f.string("")
  })
});

/* ------------------------------------------------------------------ */
/* Itens                                                                */
/* ------------------------------------------------------------------ */

export const commonItemSchema = (f: FieldFactory) => ({
  description: f.html(),
  quantity: f.number(1),
  weight: f.number(0),
  status: f.string("stowed"),
  price: f.number(0),
  tags: f.any([])
});

export const weaponItemSchema = (f: FieldFactory) => ({
  ...commonItemSchema(f),
  weapon: f.schema({
    category: f.string("melee"),
    range: f.string("melee"),
    improvised: f.boolean(false),
    grip: f.string("one"),
    traits: f.any([]),
    distance: f.schema({ effective: f.number(0), max: f.number(0) }),
    ammo: f.schema({ value: f.number(0), max: f.number(0) }),
    hit: f.schema({ attribute: f.string("auto"), bonuses: f.any([]) }),
    damage: f.schema({
      attribute: f.string("auto"),
      base: f.schema({ dice: f.number(1), die: f.string("d6"), type: f.string("physical") }),
      bonuses: f.any([])
    })
  })
});

export const abilityItemSchema = (f: FieldFactory) => ({
  ...commonItemSchema(f),
  cost: f.number(0),
  ability: f.schema({
    castingTime: f.string("auto"),
    castingCost: f.string("default"),
    categories: f.any([]),
    characteristics: f.any([]),
    enhancements: f.any([]),
    restrictions: f.schema({ id: f.string(""), description: f.html(), advances: f.number(0), advancesTarget: f.any("") }),
    // Restrições adicionais (regra da casa): [{ id, description, advances, advancesTarget }].
    extraRestrictions: f.any([]),
    manifestation: f.string("")
  }),
  abilityConfig: f.schema({
    attack: f.schema({ useOverride: f.boolean(false), attribute: f.string("default"), manualBonus: f.number(0), bonuses: f.any([]) }),
    secondary: f.schema({ attribute: f.string("vigor"), manualDcEnabled: f.boolean(false), manualDc: f.number(10) }),
    damage: f.schema({ useOverride: f.boolean(false), formula: f.string(""), type: f.string("physical"), bonuses: f.any([]) })
  })
});

export const categoryEffectItemSchema = (f: FieldFactory) => ({
  ...commonItemSchema(f),
  category: f.string("criacao"),
  cost: f.number(1),
  grade: f.number(1),
  condition: f.string(""),
  conditionDetail: f.string(""),
  castingActions: f.number(0)
});

export const featItemSchema = (f: FieldFactory) => ({
  ...commonItemSchema(f),
  requirements: f.string(""),
  rank: f.string("D")
});

export const actionItemSchema = (f: FieldFactory) => ({
  ...commonItemSchema(f),
  action: f.schema({ cost: f.any("1") })
});

export const genericItemSchema = (f: FieldFactory) => commonItemSchema(f);

export const ACTOR_SCHEMAS = {
  player: playerActorSchema,
  npc: npcActorSchema,
  summon: summonActorSchema
} as const;

export const ITEM_SCHEMAS = {
  weapon: weaponItemSchema,
  ability: abilityItemSchema,
  "category-effect": categoryEffectItemSchema,
  feat: featItemSchema,
  acao: actionItemSchema,
  item: genericItemSchema,
  consumable: genericItemSchema,
  misc: genericItemSchema
} as const;

/** Campos com HTML (enriquecidos pelo Foundry): declarados em system.json → documentTypes.htmlFields. */
export const HTML_FIELDS = {
  Actor: {
    player: [
      "player.personal.appearance.description",
      "player.personal.history.description",
      "player.personal.notes.campaign",
      "player.personal.notes.allies",
      "player.personal.notes.enemies",
      "player.personal.notes.places"
    ],
    npc: ["npc.description", "npc.notes"],
    summon: ["summon.description"]
  },
  Item: Object.fromEntries(
    Object.keys(ITEM_SCHEMAS).map((type) => [type, type === "ability" ? ["description", "ability.restrictions.description"] : ["description"]])
  )
} as const;
