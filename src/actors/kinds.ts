/**
 * Tipos de ator do sistema.
 * - "Personagem" (PJ, PN e Aliado): tem treinamentos, Reiki, ataques, habilidades e inventário.
 * - Exclusivo do PJ: Protagonismo, evoluções, Toques Finais, Pontos de Criação com limite.
 */
export const CHARACTER_TYPES = new Set(["player", "npc", "summon"]);

export const isCharacterActor = (actor: any) => CHARACTER_TYPES.has(String(actor?.type ?? ""));
export const isPlayerActor = (actor: any) => actor?.type === "player";
export const isNpcActor = (actor: any) => actor?.type === "npc";
export const isSummonActor = (actor: any) => actor?.type === "summon";
