export const ZERO_WEIGHT_BUNDLE = 5;
export const IMMOBILE_MARGIN = 5;
export const PHYSICAL_ATTRIBUTES = new Set(["corpo", "coordenacao", "agilidade"]);
export const OVERLOADED_PENALTY = -2;
export const computeCarryCapacity = (corpo, bonus = 0) => Math.max(0, 5 + Math.floor(corpo) + Math.floor(bonus));
export const computeCarriedWeight = (items) => {
    let weighted = 0;
    let zeroWeightUnits = 0;
    for (const item of items) {
        if (item.status === "dropped")
            continue;
        const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
        const weight = Math.max(0, Number(item.weight) || 0);
        if (weight === 0)
            zeroWeightUnits += quantity;
        else
            weighted += weight * quantity;
    }
    const total = weighted + Math.floor(zeroWeightUnits / ZERO_WEIGHT_BUNDLE);
    return Math.round(total * 10) / 10;
};
export const resolveEncumbrance = (weight, capacity) => {
    const overloaded = weight > capacity;
    const immobile = weight - capacity >= IMMOBILE_MARGIN;
    return { overloaded, immobile };
};
export const computeEffectiveMovement = (rate, state) => {
    const safe = Math.max(0, Math.floor(Number(rate) || 0));
    if (state.immobile)
        return 0;
    if (state.overloaded)
        return Math.floor(safe / 2);
    return safe;
};
