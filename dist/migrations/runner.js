import { SYSTEM_ID } from "../constants.js";
import { migrateActorProgression } from "./actor-progression.js";
/**
 * Versão atual do esquema de dados do sistema. Cada migração nova incrementa este número.
 * 1 = 0.3.x, 2 = Etapa 2 (progressão automática).
 */
export const CURRENT_MIGRATION_VERSION = 2;
export const MIGRATION_SETTING = "migrationVersion";
/** Migrações por versão de destino. */
const ACTOR_MIGRATIONS = {
    2: migrateActorProgression
};
export const registerMigrationSetting = () => {
    game.settings.register(SYSTEM_ID, MIGRATION_SETTING, {
        name: "Remasters RPG migration version",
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
    if (!Object.keys(updates).length)
        return false;
    await actor.update(updates, { render: false, rmrpgMigration: true });
    return true;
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
    const hasActors = (game.actors?.size ?? 0) > 0;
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
