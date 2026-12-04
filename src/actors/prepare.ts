import { RANK_BONUS_BY_RANK } from "../constants.js";
import { computeReikiMax, listAdvancements, rankFromEvolutions } from "../rules/progression.js";
import {
  allowedSizes,
  normalizeRank,
  normalizeSummonConfig,
  RANK_EXTRA_DICE,
  summonAttributeCheck,
  summonHpMax,
  summonLocomotions,
  summonMovement,
  summonPaBudget,
  summonPaSpent,
  summonReikiCharges,
  summonResistances,
  summonSenses,
  summonSkillRules,
  type Rank
} from "../rules/summon.js";

const toInt = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
};

/** Cargas de reiki: limita o atual ao máximo; sem valor salvo, começa cheio. */
const applyReiki = (shared: any, max: number) => {
  shared.reiki ??= {};
  const raw = Number(shared.reiki.current);
  const current = Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : max;
  shared.reiki.max = Math.max(0, max);
  shared.reiki.current = Math.min(current, shared.reiki.max);
};

/** PN: Cargas de Reiki = BR + 1 + ajuste (mesma regra de personagem), menos a penalidade de Duração (Dia). */
export const preparePnData = (system: any, rankBonus: number, dayPenalty = 0) => {
  system.player ??= {};
  const shared = system.player;
  shared.reiki ??= {};
  shared.reiki.bonus = toInt(shared.reiki.bonus);
  shared.reiki.dayPenalty = dayPenalty;
  applyReiki(shared, computeReikiMax(rankBonus, shared.reiki.bonus) - dayPenalty);
  shared.rest ??= {};
  shared.rest.pausesUsed = Math.max(0, toInt(shared.rest.pausesUsed));
};

export type CommanderInfo = { id: string; name: string; rank: Rank; evolutions: number; type: string } | null;

/** Lê Rank e evoluções do comandante a partir dos dados salvos (não depende da ordem de preparação). */
export const readCommander = (commander: any): CommanderInfo => {
  if (!commander) return null;
  const source = commander._source?.system ?? commander.system ?? {};
  if (commander.type === "player") {
    const evolutions = listAdvancements(source.player?.advancements).length;
    return { id: commander.id, name: commander.name, rank: rankFromEvolutions(evolutions).rank as Rank, evolutions, type: "player" };
  }
  return { id: commander.id, name: commander.name, rank: normalizeRank(source.rank?.value), evolutions: 0, type: commander.type };
};

/** Rank do Aliado: sempre o do comandante; sem comandante, o Rank salvo na ficha. */
export const resolveSummonRank = (system: any, commander: CommanderInfo): Rank =>
  commander ? commander.rank : normalizeRank(system?.rank?.value);

/**
 * Aliado: aplica a ficha base do tipo e as características compradas.
 * - HP máximo calculado (tipo + Rank + Durão + evoluções do comandante na origem Vantagem + ajuste);
 * - resistências automáticas somadas às da ficha (guardadas em resistanceAuto);
 * - movimento 7 com Veloz; treinamentos fixos do tipo sempre treinados; cargas de reiki das características.
 */
export const prepareSummonData = (system: any, rank: Rank, commander: CommanderInfo) => {
  const config = normalizeSummonConfig(system.summon);
  const br = RANK_BONUS_BY_RANK[rank];

  system.hp ??= {};
  system.hp.bonus = toInt(system.hp.bonus);
  system.hp.max = summonHpMax({ config, rank, commanderEvolutions: commander?.evolutions ?? 0, bonus: system.hp.bonus });

  const auto = summonResistances(config, rank);
  system.resistance ??= {};
  system.resistanceAuto = auto;
  for (const [key, value] of Object.entries(auto)) {
    system.resistance[key] = toInt(system.resistance[key]) + value;
  }

  system.movement ??= {};
  const storedRate = Number(system.movement.rate);
  system.movement.rate = Math.max(Number.isFinite(storedRate) ? storedRate : 5, summonMovement(config));

  system.player ??= {};
  const shared = system.player;
  const skillRules = summonSkillRules(config);
  shared.skills ??= {};
  for (const key of skillRules.fixed) {
    shared.skills[key] ??= {};
    shared.skills[key].trained = true;
  }
  shared.reiki ??= {};
  shared.reiki.bonus = toInt(shared.reiki.bonus);
  applyReiki(shared, summonReikiCharges(config) + shared.reiki.bonus);
  shared.rest ??= {};
  shared.rest.pausesUsed = Math.max(0, toInt(shared.rest.pausesUsed));

  const attributes = ["corpo", "coordenacao", "agilidade", "atencao", "mente", "carisma"].map((key) =>
    toInt(system.attributes?.[key]?.value)
  );
  const trainedChosen = Object.entries(shared.skills)
    .filter(([key, skill]: [string, any]) => key !== "custom" && skill?.trained && !skillRules.fixed.includes(key))
    .length;

  const budget = summonPaBudget(config.origin, rank, config.paBonus);
  const spent = summonPaSpent(config);
  system.summon ??= {};
  system.summon.computed = {
    config,
    rank,
    rankBonus: br,
    commander,
    pa: { budget, spent, remaining: budget - spent },
    sizes: allowedSizes(config),
    senses: summonSenses(config),
    locomotions: summonLocomotions(config),
    extraDice: RANK_EXTRA_DICE[rank],
    attributes: summonAttributeCheck(attributes, rank),
    skills: { ...skillRules, chosen: trainedChosen }
  };
  return system.summon.computed;
};
