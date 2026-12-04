const normalizeCollection = (raw) => {
    if (Array.isArray(raw))
        return raw;
    if (!raw || typeof raw !== "object")
        return [];
    return Object.entries(raw)
        .filter(([key]) => /^\d+$/.test(key))
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([, entry]) => entry);
};
const toTagEntry = (entry) => {
    if (typeof entry === "string") {
        return {
            name: String(entry ?? "").trim(),
            tooltip: ""
        };
    }
    return {
        name: String(entry?.name ?? "").trim(),
        tooltip: String(entry?.tooltip ?? "").trim()
    };
};
const toNameSet = (input) => {
    const names = new Set();
    if (!input)
        return names;
    for (const value of input) {
        const normalized = String(value ?? "").trim().toLowerCase();
        if (normalized)
            names.add(normalized);
    }
    return names;
};
export const normalizeTagEntries = (raw, opts = {}) => {
    const excluded = toNameSet(opts.excludeNames);
    return normalizeCollection(raw)
        .map(toTagEntry)
        .filter((entry) => Boolean(entry.name))
        .filter((entry) => !excluded.has(entry.name.toLowerCase()));
};
export const dedupeTagEntries = (entries) => {
    const deduped = [];
    const indexByKey = new Map();
    for (const entry of entries) {
        const key = String(entry?.name ?? "").trim().toLowerCase();
        if (!key)
            continue;
        const existingIndex = indexByKey.get(key);
        if (existingIndex === undefined) {
            indexByKey.set(key, deduped.length);
            deduped.push({
                name: String(entry.name ?? "").trim(),
                tooltip: String(entry.tooltip ?? "").trim()
            });
            continue;
        }
        const nextTooltip = String(entry.tooltip ?? "").trim();
        if (!nextTooltip)
            continue;
        if (!deduped[existingIndex].tooltip) {
            deduped[existingIndex].tooltip = nextTooltip;
        }
    }
    return deduped;
};
export const mergeManagedTags = (input) => {
    const currentEntries = normalizeTagEntries(input.current, { excludeNames: input.excludeNames });
    const managedEntries = normalizeTagEntries(input.managed, { excludeNames: input.excludeNames });
    const managedNames = toNameSet(input.managedNames);
    if (!managedNames.size) {
        for (const entry of managedEntries) {
            managedNames.add(entry.name.toLowerCase());
        }
    }
    const preserved = currentEntries.filter((entry) => !managedNames.has(entry.name.toLowerCase()));
    return dedupeTagEntries([...preserved, ...managedEntries]);
};
export const collectTagNames = (raw) => dedupeTagEntries(normalizeTagEntries(raw)).map((entry) => entry.name);
