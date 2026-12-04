/**
 * Compêndios do sistema.
 *
 * O conteúdo vem de arquivos JSON gerados a partir do livro (compendia/*.json, ver scripts/compendia).
 * Ao abrir o mundo, o primeiro Narrador ativo confere a versão de cada compêndio e, se mudou,
 * troca os documentos do sistema (marcados com a flag "seeded") pelos novos, mantendo os mesmos IDs.
 * Documentos criados pelo grupo dentro dos compêndios nunca são tocados.
 */
import { SYSTEM_ID } from "../constants.js";
import { localize } from "../sheets/global-functions/utils.js";
export const COMPENDIA_STATE_SETTING = "compendiaState";
export const COMPENDIA_RESEED_SETTING = "compendiaReseed";
const basePath = () => `systems/${SYSTEM_ID}/compendia`;
const fetchJson = async (file) => {
    const response = await fetch(`${basePath()}/${file}`, { cache: "no-cache" });
    if (!response.ok)
        throw new Error(`${file}: HTTP ${response.status}`);
    return (await response.json());
};
const isSeeded = (doc) => Boolean(doc?.getFlag?.(SYSTEM_ID, "seeded") ?? doc?.flags?.[SYSTEM_ID]?.seeded);
/** O primeiro Narrador ativo (por id) faz a atualização; os demais não fazem nada. */
const isResponsibleGM = () => {
    if (!game.user?.isGM)
        return false;
    const gms = (game.users?.contents ?? []).filter((user) => user.active && user.isGM).sort((a, b) => (a.id < b.id ? -1 : 1));
    return !gms.length || gms[0].id === game.user.id;
};
/** Troca o conteúdo do sistema num compêndio: remove os documentos semeados e cria os novos com os mesmos IDs. */
export const seedPack = async (pack, docs) => {
    const wasLocked = Boolean(pack.locked);
    if (wasLocked)
        await pack.configure({ locked: false });
    try {
        const existing = await pack.getDocuments();
        const seededIds = existing.filter(isSeeded).map((doc) => doc.id);
        const userIds = new Set(existing.filter((doc) => !isSeeded(doc)).map((doc) => doc.id));
        const DocumentClass = pack.documentClass;
        if (seededIds.length)
            await DocumentClass.deleteDocuments(seededIds, { pack: pack.collection });
        // Um documento do grupo com o mesmo ID (improvável) é preservado: o do sistema fica de fora.
        const toCreate = docs.filter((doc) => !userIds.has(doc._id));
        for (let index = 0; index < toCreate.length; index += 100) {
            await DocumentClass.createDocuments(toCreate.slice(index, index + 100), { pack: pack.collection, keepId: true });
        }
        return toCreate.length;
    }
    finally {
        if (wasLocked)
            await pack.configure({ locked: true });
    }
};
/** Confere o manifesto e atualiza os compêndios que mudaram (ou todos, se forçado). */
export const syncCompendia = async ({ force = false } = {}) => {
    if (!isResponsibleGM())
        return;
    let manifest;
    try {
        manifest = await fetchJson("manifest.json");
    }
    catch (error) {
        console.error("remasters-rpg | Manifesto dos compêndios não encontrado", error);
        return;
    }
    const state = { ...(game.settings.get(SYSTEM_ID, COMPENDIA_STATE_SETTING) ?? {}) };
    const pending = Object.entries(manifest.packs).filter(([name, info]) => force || state[name] !== info.hash);
    if (!pending.length)
        return;
    ui.notifications?.info(localize("RMRPG.Compendia.Updating"));
    const updated = [];
    for (const [name, info] of pending) {
        const pack = game.packs?.get(`${SYSTEM_ID}.${name}`);
        if (!pack) {
            console.warn(`remasters-rpg | Compêndio ${name} não declarado no system.json`);
            continue;
        }
        try {
            const docs = await fetchJson(`${name}.json`);
            await seedPack(pack, docs);
            state[name] = info.hash;
            updated.push(pack.metadata?.label ?? name);
        }
        catch (error) {
            console.error(`remasters-rpg | Falha ao atualizar o compêndio ${name}`, error);
            ui.notifications?.error(game.i18n.format("RMRPG.Compendia.Failed", { name }));
        }
    }
    await game.settings.set(SYSTEM_ID, COMPENDIA_STATE_SETTING, state);
    if (updated.length)
        ui.notifications?.info(game.i18n.format("RMRPG.Compendia.Updated", { list: updated.join(", ") }));
};
export const registerCompendiaSettings = () => {
    game.settings.register(SYSTEM_ID, COMPENDIA_STATE_SETTING, {
        scope: "world",
        config: false,
        type: Object,
        default: {}
    });
    game.settings.register(SYSTEM_ID, COMPENDIA_RESEED_SETTING, {
        name: "RMRPG.Compendia.ReseedName",
        hint: "RMRPG.Compendia.ReseedHint",
        scope: "world",
        config: true,
        type: Boolean,
        default: false,
        onChange: async (value) => {
            if (!value || !isResponsibleGM())
                return;
            await syncCompendia({ force: true });
            await game.settings.set(SYSTEM_ID, COMPENDIA_RESEED_SETTING, false);
        }
    });
};
export const registerCompendiaHooks = () => {
    Hooks.once("ready", () => {
        void syncCompendia();
    });
};
