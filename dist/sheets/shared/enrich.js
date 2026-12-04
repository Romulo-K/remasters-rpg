import { enrichHTML } from "../../foundry/compat.js";
const enrichOne = async (document, value) => {
    const raw = String(value ?? "");
    if (!raw)
        return "";
    try {
        return await enrichHTML(raw, {
            relativeTo: document,
            secrets: Boolean(document?.isOwner),
            rollData: typeof document?.getRollData === "function" ? document.getRollData() : {}
        });
    }
    catch (error) {
        console.warn("RMRPG | Falha ao enriquecer texto", error);
        return raw;
    }
};
/** Enriquece vários campos de uma vez: { chave: htmlBruto } → { chave: htmlEnriquecido }. */
export const enrichFields = async (document, fields) => {
    const entries = await Promise.all(Object.entries(fields).map(async ([key, value]) => [key, await enrichOne(document, value)]));
    return Object.fromEntries(entries);
};
export const enrichActorContext = async (actor, context) => {
    const personal = actor?.system?.player?.personal ?? {};
    context.enriched = await enrichFields(actor, {
        appearance: personal.appearance?.description,
        history: personal.history?.description,
        campaign: personal.notes?.campaign,
        allies: personal.notes?.allies,
        enemies: personal.notes?.enemies,
        places: personal.notes?.places,
        npcDescription: actor?.system?.npc?.description,
        npcNotes: actor?.system?.npc?.notes,
        summonDescription: actor?.system?.summon?.description
    });
    context.documentUuid = actor?.uuid ?? "";
    return context;
};
export const enrichItemContext = async (item, context) => {
    context.enriched = await enrichFields(item, {
        description: item?.system?.description,
        restrictions: context.ability?.restrictions?.description ?? item?.system?.ability?.restrictions?.description
    });
    context.documentUuid = item?.uuid ?? "";
    return context;
};
