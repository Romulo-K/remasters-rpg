/**
 * Modificadores de rolagem (livro, Cap. 5 — "Modificadores de Rolagem").
 *
 * - Componentes base (atributo, bônus de rank, bônus de treinamento) sempre somam.
 * - Bônus e penalidades de Estado, Habilidade e Situacional: entre os do mesmo tipo,
 *   vale apenas o maior bônus e apenas a maior penalidade.
 * - Modificadores "sem tipo": penalidades sempre acumulam; bônus sem tipo (ex.: bônus
 *   digitados num item) também somam, para não descartar valores sem classificação.
 */
export type ModifierKind = "attribute" | "rank" | "training" | "state" | "ability" | "situational" | "untyped";

export const MODIFIER_KINDS: ModifierKind[] = ["attribute", "rank", "training", "state", "ability", "situational", "untyped"];

/** Tipos que o jogador pode escolher ao adicionar um modificador manual. */
export const CUSTOM_MODIFIER_KINDS: ModifierKind[] = ["state", "ability", "situational", "untyped"];

export const TYPED_KINDS = new Set<ModifierKind>(["state", "ability", "situational"]);

export type StackableModifier = {
  value: number;
  checked: boolean;
  kind?: ModifierKind | string | null;
};

export const normalizeModifierKind = (kind: unknown): ModifierKind =>
  MODIFIER_KINDS.includes(kind as ModifierKind) ? (kind as ModifierKind) : "untyped";

/**
 * Retorna, para cada modificador (mesma ordem), se ele entra na soma.
 * Em empate entre dois do mesmo tipo, conta o primeiro da lista.
 */
export const resolveAppliedModifiers = (modifiers: StackableModifier[]): boolean[] => {
  const applied = modifiers.map(() => false);
  const bestBonus = new Map<ModifierKind, number>();
  const worstPenalty = new Map<ModifierKind, number>();

  modifiers.forEach((modifier, index) => {
    if (!modifier?.checked) return;
    const value = Math.floor(Number(modifier.value) || 0);
    if (value === 0) return;
    const kind = normalizeModifierKind(modifier.kind);

    if (!TYPED_KINDS.has(kind)) {
      applied[index] = true;
      return;
    }

    const bucket = value > 0 ? bestBonus : worstPenalty;
    const currentIndex = bucket.get(kind);
    if (currentIndex === undefined) {
      bucket.set(kind, index);
      return;
    }
    const currentValue = Math.floor(Number(modifiers[currentIndex].value) || 0);
    if (Math.abs(value) > Math.abs(currentValue)) bucket.set(kind, index);
  });

  for (const index of [...bestBonus.values(), ...worstPenalty.values()]) applied[index] = true;
  return applied;
};

export const sumStackedModifiers = (modifiers: StackableModifier[]) => {
  const applied = resolveAppliedModifiers(modifiers);
  return modifiers.reduce((total, modifier, index) => total + (applied[index] ? Math.floor(Number(modifier.value) || 0) : 0), 0);
};
