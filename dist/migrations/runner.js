import { SYSTEM_ID } from "../constants.js";
import { migrateActorProgression } from "./actor-progression.js";
import { migrateWeaponItem } from "./weapon-attacks.js";
import { buildConditionCategoryData, migrateAbilityItem } from "./ability-book.js";
import { ABILITY_PARENT_FLAG } from "../constants.js";
/**
 * Versão atual do esquema de dados do sistema. Cada migração nova incrementa este número.
 * 1 = 0.3.x, 2 = Etapa 2 (progressão automática), 3 = Etapa 3 (armas, traços e dano),
 * 4 = Etapa 4 (habilidades conforme o livro).
 */
export const CURRENT_MIGRATION_VERSION = 4;
export const MIGRATION_SETTING = "migrationVersion";
/** Migrações por versão de destino. */
const ACTOR_MIGRATIONS = {
    2: migrateActorProgression
};
/** Migrações de itens por versão de destino (itens do mundo e itens embutidos em atores). */
const ITEM_MIGRATIONS = {
    3: migrateWeaponItem,
    4: (source) => migrateAbilityItem(source).updates
};
/** Antigas características Condição a converter em categorias (só a partir da versão 4). */
const legacyConditionGrades = (source, fromVersion) => fromVersion < 4 ? migrateAbilityItem(source).conditionGrades : [];
const conditionCategoryName = () => {
    try {
        return game.i18n.localize("RMRPG.Item.Ability.Category.Condicao");
    }
    catch (_error) {
        return "Condição";
    }
};
const collectItemUpdates = (source, fromVersion) => {
    const updates = {};
    for (let version = fromVersion + 1; version <= CURRENT_MIGRATION_VERSION; version += 1) {
        const migrate = ITEM_MIGRATIONS[version];
        if (!migrate)
            continue;
        Object.assign(updates, migrate(source));
    }
    return updates;
};
export const registerMigrationSetting = () => {
    game.settings.register(SYSTEM_ID, MIGRATION_SETTING, {
        name: "Versão de migração do Remasters RPG",
        scope: "world",
        config: false,
        type: Number,
        default: 0
    });
};
const collectActorUpdates = (source, fromVersion) => {
    const updates = {};
    for (let version = fromVersion + 1; version <= CURRENT_MIGRATION_VERSION; version += 1) {
        const migrate = ACTOR_MIGRATIONS[version];
        if (!migrate)
            continue;
        Object.assign(updates, migrate(source));
    }
    return updates;
};
const migrateActorDocument = async (actor, fromVersion) => {
    const source = actor.toObject();
    const updates = collectActorUpdates(source, fromVersion);
    let changed = false;
    if (Object.keys(updates).length) {
        await actor.update(updates, { render: false, rmrpgMigration: true });
        changed = true;
    }
    const itemUpdates = (source.items ?? [])
        .map((itemSource) => ({ _id: itemSource._id, ...collectItemUpdates(itemSource, fromVersion) }))
        .filter((entry) => Object.keys(entry).length > 1);
    if (itemUpdates.length) {
        await actor.updateEmbeddedDocuments("Item", itemUpdates, { render: false, rmrpgMigration: true });
        changed = true;
    }
    // Condição virou categoria: cria o efeito de categoria ligado à habilidade.
    const categoryCreates = [];
    for (const itemSource of source.items ?? []) {
        for (const grade of legacyConditionGrades(itemSource, fromVersion)) {
            const data = buildConditionCategoryData(grade, conditionCategoryName());
            categoryCreates.push({
                name: data.name,
                type: "category-effect",
                img: "icons/svg/book.svg",
                system: data,
                flags: { [SYSTEM_ID]: { [ABILITY_PARENT_FLAG]: itemSource._id } }
            });
        }
    }
    if (categoryCreates.length) {
        await actor.createEmbeddedDocuments("Item", categoryCreates, { render: false, rmrpgMigration: true });
        changed = true;
    }
    return changed;
};
/**
 * Executa as migrações pendentes. Só o Mestre executa; jogadores apenas usam os dados já migrados.
 * Atores do mundo e atores sintéticos de tokens não vinculados (em todas as cenas) são atualizados.
 */
export const runPendingMigrations = async () => {
    if (!game.user?.isGM)
        return;
    const stored = Number(game.settings.get(SYSTEM_ID, MIGRATION_SETTING) ?? 0);
    if (stored >= CURRENT_MIGRATION_VERSION)
        return;
    // Mundo novo, sem atores: nada a migrar.
    const hasActors = (game.actors?.size ?? 0) > 0 || (game.items?.size ?? 0) > 0;
    if (!hasActors) {
        await game.settings.set(SYSTEM_ID, MIGRATION_SETTING, CURRENT_MIGRATION_VERSION);
        return;
    }
    ui.notifications?.info(game.i18n.localize("RMRPG.Migration.Started"), { permanent: true });
    let migrated = 0;
    let failed = 0;
    for (const actor of game.actors?.contents ?? []) {
        try {
            if (await migrateActorDocument(actor, stored))
                migrated += 1;
        }
        catch (error) {
            failed += 1;
            console.error(`${SYSTEM_ID} | Falha ao migrar o ator ${actor?.name}`, error);
        }
    }
    for (const item of game.items?.contents ?? []) {
        try {
            const itemSource = item.toObject();
            const updates = collectItemUpdates(itemSource, stored);
            const grades = legacyConditionGrades(itemSource, stored);
            if (grades.length) {
                const categories = Array.isArray(itemSource.system?.ability?.categories) ? [...itemSource.system.ability.categories] : [];
                for (const grade of grades)
                    categories.push({ id: "", uuid: "", img: "icons/svg/book.svg", ...buildConditionCategoryData(grade, conditionCategoryName()) });
                updates["system.ability.categories"] = categories;
            }
            if (Object.keys(updates).length) {
                await item.update(updates, { render: false, rmrpgMigration: true });
                migrated += 1;
            }
        }
        catch (error) {
            failed += 1;
            console.error(`${SYSTEM_ID} | Falha ao migrar o item ${item?.name}`, error);
        }
    }
    for (const scene of game.scenes?.contents ?? []) {
        for (const token of scene.tokens?.contents ?? []) {
            if (token.actorLink || !token.actor)
                continue;
            try {
                if (await migrateActorDocument(token.actor, stored))
                    migrated += 1;
            }
            catch (error) {
                failed += 1;
                console.error(`${SYSTEM_ID} | Falha ao migrar o token ${token?.name} (cena ${scene?.name})`, error);
            }
        }
    }
    if (failed === 0) {
        await game.settings.set(SYSTEM_ID, MIGRATION_SETTING, CURRENT_MIGRATION_VERSION);
        ui.notifications?.info(game.i18n.format("RMRPG.Migration.Finished", { count: migrated }), { permanent: true });
    }
    else {
        ui.notifications?.error(game.i18n.format("RMRPG.Migration.Failed", { count: failed }), { permanent: true });
    }
};
