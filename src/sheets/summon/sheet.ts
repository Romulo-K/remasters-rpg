import { SKILL_DEFS } from "../actor/config.js";
import { formatSigned, localize } from "../global-functions/utils.js";
import {
  KINDS,
  PURCHASABLE_TRAITS,
  SENSES,
  SPECIAL_MOVES,
  STRIKES,
  SUMMON_KINDS,
  SUMMON_ORIGINS,
  SUMMON_TRAIT_MAP,
  normalizeSummonConfig,
  summonStrikes,
  traitCost,
  traitIssues,
  type SummonConfig,
  type TraitIssue
} from "../../rules/summon.js";
import { presenceLimits } from "../../actions/summon.js";
import { bindSummonActions } from "./listeners.js";

const label = (key: string) => localize(key);
const traitName = (id: string) => label(`RMRPG.Summon.TraitNames.${id}`);
const skillLabel = (key: string) => {
  const def = SKILL_DEFS.find((entry) => entry.key === key);
  return def ? label(def.labelKey) : key;
};

/** Texto da escolha de uma característica (tipo de dano, sentido, locomoção, golpe). */
export const traitChoiceLabel = (id: string, choice?: string) => {
  if (!choice) return "";
  if (id === "resiliente") return label(`RMRPG.Actor.Resistance.${choice.charAt(0).toUpperCase()}${choice.slice(1)}`);
  if (id === "sentido-adicional") return label(`RMRPG.Summon.SensesList.${choice}`);
  if (id === "locomocao-especial") return label(`RMRPG.Summon.LocomotionsList.${choice}`);
  if (id === "golpe-aprimorado" || id === "golpe-adicional") return label(`RMRPG.Summon.StrikeChoices.${choice}`);
  return choice;
};

/** Mensagem de um problema de requisito. */
export const issueText = (issue: TraitIssue) => {
  let detail = issue.detail ?? "";
  if (issue.code === "kind") detail = detail.split(",").map((k) => label(`RMRPG.Summon.Kinds.${k}`)).join(" / ");
  if (issue.code === "origin") detail = detail.split(",").map((o) => label(`RMRPG.Summon.Origins.${o}`)).join(" / ");
  if (issue.code === "traits") detail = traitName(detail);
  if (issue.code === "sense") detail = label(`RMRPG.Summon.SensesList.${detail}`);
  if (issue.code === "locomotion") detail = label(`RMRPG.Summon.LocomotionsList.${detail}`);
  if (issue.code === "size") detail = label(`RMRPG.Summon.Sizes.${detail}`);
  return game.i18n.format(`RMRPG.Summon.Issues.${issue.code}`, { detail });
};

const strikeFormula = (strike: { dice: number; die: string; category: string }) =>
  `${strike.dice}${strike.die}${strike.category === "melee" ? ` + ${label("RMRPG.Actor.Attributes.Corpo")}` : ""}`;

const traitLabels = (traits: Array<{ id: string; value: number; subtype?: string }>) =>
  traits.map((trait) => {
    const name = label(`RMRPG.Attack.Traits.${trait.id}`);
    if (trait.value) return `${name} ${trait.value}`;
    if (trait.subtype) return `${name} (${trait.subtype.charAt(0).toUpperCase()}${trait.subtype.slice(1)})`;
    return name;
  });

const buildTraitRows = (config: SummonConfig, rank: string) =>
  config.traits.map((entry, index) => {
    const spec = SUMMON_TRAIT_MAP.get(entry.id);
    const issues = traitIssues(config, rank, entry, index).map(issueText);
    return {
      index,
      id: entry.id,
      name: traitName(entry.id),
      choiceLabel: traitChoiceLabel(entry.id, entry.choice),
      cost: traitCost(entry.id, entry.choice),
      group: spec ? label(`RMRPG.Summon.Groups.${spec.group}`) : "",
      summary: label(`RMRPG.Summon.TraitSummaries.${entry.id}`),
      rankLabel: entry.id === "durao" && entry.rank ? `Rank ${entry.rank}` : "",
      issues,
      hasIssues: issues.length > 0
    };
  });

const options = (values: readonly string[], prefix: string, selected: string) =>
  values.map((value) => ({ value, label: label(`${prefix}.${value}`), selected: value === selected }));

export const applySummonContext = (sheet: any, context: any) => {
  const actor = context.actor;
  const system = actor.system ?? {};
  const computed = system.summon?.computed ?? {};
  const config: SummonConfig = computed.config ?? normalizeSummonConfig(system.summon);
  const rank = String(computed.rank ?? system.rank?.value ?? "D");
  const kind = KINDS[config.kind];
  const commanderId = String(actor._source?.system?.summon?.commander ?? "");

  const commanderOptions = [
    { value: "", label: label("RMRPG.Summon.NoCommander") },
    ...(game.actors?.contents ?? [])
      .filter((other: any) => other.id !== actor.id && (other.type === "player" || other.type === "npc") && other.visible !== false)
      .sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))
      .map((other: any) => ({ value: other.id, label: other.name }))
  ].map((option) => ({ ...option, selected: option.value === commanderId }));

  const strikes = summonStrikes(config, rank).map((strike) => ({
    name: label(`RMRPG.Summon.Strikes.${strike.key}`),
    role: label(`RMRPG.Summon.StrikeRoles.${strike.role}`),
    formula: strikeFormula(strike),
    type: label(`RMRPG.Actor.Resistance.${strike.type.charAt(0).toUpperCase()}${strike.type.slice(1)}`),
    distance: strike.distance ? `${strike.distance.effective}/${strike.distance.max}` : "",
    traits: traitLabels(strike.traits).join(", ")
  }));

  const presence = presenceLimits(commanderId);
  const presenceWarnings: string[] = [];
  if (presence?.advantageOver) presenceWarnings.push(game.i18n.format("RMRPG.Summon.Presence.AdvantageOver", { count: presence.advantage }));
  if (presence?.evokedOver)
    presenceWarnings.push(game.i18n.format("RMRPG.Summon.Presence.EvokedOver", { count: presence.evoked, max: presence.maxEvoked }));

  const pa = computed.pa ?? { budget: 0, spent: 0, remaining: 0 };
  const attributes = computed.attributes ?? { total: 0, expected: 15, remaining: 0, valid: true, overMax: false };
  const skills = computed.skills ?? { fixed: kind.fixedSkills, choices: kind.skillChoices, choiceOptions: kind.skillChoiceOptions, chosen: 0 };

  context.summon = {
    config,
    rank,
    hasCommander: Boolean(computed.commander),
    commanderId,
    commanderName: computed.commander?.name ?? "",
    commanderOptions,
    originOptions: options(SUMMON_ORIGINS, "RMRPG.Summon.Origins", config.origin),
    originHint: label(`RMRPG.Summon.OriginHints.${config.origin}`),
    kindOptions: options(SUMMON_KINDS, "RMRPG.Summon.Kinds", config.kind),
    sizeOptions: options(computed.sizes ?? kind.sizes, "RMRPG.Summon.Sizes", config.size),
    isAnimal: config.kind === "animal",
    isAbility: config.origin === "ability",
    evoked: actor._source?.system?.summon?.evoked !== false,
    senseOptions: options(
      SENSES.filter((sense) => sense !== "ver-invisivel"),
      "RMRPG.Summon.SensesList",
      config.startingSense
    ),
    moveOptions: options(["veloz", ...SPECIAL_MOVES], "RMRPG.Summon.Moves", config.startingMove),
    principalOptions: kind.principalOptions.map((key) => ({
      value: key,
      label: `${label(`RMRPG.Summon.Strikes.${key}`)} (${STRIKES[key].dice}${STRIKES[key].die})`,
      selected: key === config.principal
    })),
    hasPrincipalChoice: kind.principalOptions.length > 1,
    base: {
      hp: kind.hp,
      resistance: label(`RMRPG.Actor.Resistance.${kind.resistance.charAt(0).toUpperCase()}${kind.resistance.slice(1)}`),
      fixedSkills: kind.fixedSkills.map(skillLabel).join(", "),
      skillChoices: skills.choices,
      skillChoiceOptions: skills.choiceOptions.length ? skills.choiceOptions.map(skillLabel).join(" / ") : label("RMRPG.Summon.AnySkill"),
      freeTraits: kind.freeTraits.map(traitName).join(", ")
    },
    senses: (computed.senses ?? []).map((sense: string) => label(`RMRPG.Summon.SensesList.${sense}`)).join(", "),
    locomotions: (computed.locomotions ?? []).map((move: string) => label(`RMRPG.Summon.LocomotionsList.${move}`)).join(", "),
    strikes,
    pa: { ...pa, over: pa.remaining < 0 },
    paBonus: Math.trunc(Number(actor._source?.system?.summon?.paBonus ?? 0)),
    attributes: {
      ...attributes,
      text: game.i18n.format("RMRPG.Summon.AttributesTotal", { total: attributes.total, expected: attributes.expected }),
      warn: !attributes.valid
    },
    traits: buildTraitRows(config, rank),
    presenceWarnings,
    extraDice: Number(computed.extraDice ?? 0),
    extraDiceLabel: formatSigned(Number(computed.extraDice ?? 0))
  };

  // Treinamentos: os do tipo ficam travados; o limite inclui os fixos + os à escolha.
  const fixed = new Set(skills.fixed);
  for (const entry of context.skillEntries ?? []) {
    if (fixed.has(entry.key)) entry.locked = true;
  }
  const trainedCount = (context.skillEntries ?? []).filter((entry: any) => entry.trained).length;
  const allowed = skills.fixed.length + skills.choices;
  context.trainingSummary = { used: trainedCount, allowed, over: trainedCount > allowed };
  context.pcOverspent = false;
};

export const bindSummonListeners = (sheet: any, html: JQuery) => {
  bindSummonActions(sheet, html);
};

/** Lista de características compráveis, agrupada, com custo e motivo de indisponibilidade. */
export const purchasableTraitGroups = (config: SummonConfig, rank: string, issuesFor: (id: string) => TraitIssue[]) => {
  const groups = new Map<string, Array<{ id: string; label: string; disabled: boolean }>>();
  for (const spec of PURCHASABLE_TRAITS) {
    const issues = issuesFor(spec.id).filter((issue) => issue.code !== "duplicateChoice");
    const costText = spec.costByChoice ? `${spec.cost}–${Math.max(...Object.values(spec.costByChoice))} PA` : `${spec.cost} PA`;
    const reason = issues.length ? ` — ${label("RMRPG.Summon.Unavailable")}: ${issues.map(issueText).join("; ")}` : "";
    const list = groups.get(spec.group) ?? [];
    list.push({ id: spec.id, label: `${traitName(spec.id)} (${costText})${reason}`, disabled: issues.length > 0 });
    groups.set(spec.group, list);
  }
  return Array.from(groups.entries()).map(([group, entries]) => ({ group: label(`RMRPG.Summon.Groups.${group}`), entries }));
};
