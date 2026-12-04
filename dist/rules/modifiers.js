export const MODIFIER_KINDS = ["attribute", "rank", "training", "state", "ability", "situational", "untyped"];
/** Tipos que o jogador pode escolher ao adicionar um modificador manual. */
export const CUSTOM_MODIFIER_KINDS = ["state", "ability", "situational", "untyped"];
export const TYPED_KINDS = new Set(["state", "ability", "situational"]);
export const normalizeModifierKind = (kind) => MODIFIER_KINDS.includes(kind) ? kind : "untyped";
/**
 * Retorna, para cada modificador (mesma ordem), se ele entra na soma.
 * Em empate entre dois do mesmo tipo, conta o primeiro da lista.
 */
export const resolveAppliedModifiers = (modifiers) => {
    const applied = modifiers.map(() => false);
    const bestBonus = new Map();
    const worstPenalty = new Map();
    modifiers.forEach((modifier, index) => {
        if (!modifier?.checked)
            return;
        const value = Math.floor(Number(modifier.value) || 0);
        if (value === 0)
            return;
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
        if (Math.abs(value) > Math.abs(currentValue))
            bucket.set(kind, index);
    });
    for (const index of [...bestBonus.values(), ...worstPenalty.values()])
        applied[index] = true;
    return applied;
};
export const sumStackedModifiers = (modifiers) => {
    const applied = resolveAppliedModifiers(modifiers);
    return modifiers.reduce((total, modifier, index) => total + (applied[index] ? Math.floor(Number(modifier.value) || 0) : 0), 0);
};
