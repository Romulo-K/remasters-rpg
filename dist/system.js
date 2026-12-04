import { registerTagLabelHelper } from "./ui/tag-labels.js";
import { registerDataModels } from "./data/models.js";
import { ActorDocument, ActorSheetV1, ItemDocument, ItemSheetV1, loadTemplates, registerSheet, unregisterSheet } from "./foundry/compat.js";
import { ABILITY_PARENT_FLAG, SYSTEM_ID } from "./constants.js";
import { ENCUMBRANCE_SETTING, RMRPGActor } from "./documents/actor.js";
import { RMRPGItem } from "./documents/item.js";
import { RMRPGActorSheet } from "./sheets/actor/sheet.js";
import { RMRPGItemSheet } from "./sheets/item/sheet.js";
import { syncAbilitiesForCategoryEffect } from "./abilities/category-effects.js";
import { setupCheckChatInteractions } from "./sheets/player/rolls/chat.js";
import { registerDamageSocket, setupDamageCardInteractions } from "./sheets/player/rolls/damage-apply.js";
import { setupAbilityCastChatInteractions } from "./sheets/player/abilities/chat.js";
import { INITIATIVE_DECIMALS, INITIATIVE_FORMULA } from "./rules/initiative.js";
import { registerMigrationSetting, runPendingMigrations } from "./migrations/runner.js";
import { registerConditionHooks, registerConditionSocket, registerStatusEffects } from "./actions/conditions.js";
import { registerHpThresholdHooks } from "./actions/death.js";
import { CONDITION_AUTOMATION_SETTING, RMRPGCombat } from "./documents/combat.js";
const applyPunkCityTheme = (enabled) => {
    document.body?.classList.toggle("punk-city", enabled);
};
const deleteLinkedCategoryEffectsForAbility = async (abilityItem) => {
    if (!abilityItem || abilityItem.type !== "ability")
        return;
    const actor = abilityItem.parent;
    if (actor?.documentName !== "Actor")
        return;
    const abilityId = String(abilityItem.id ?? "");
    if (!abilityId)
        return;
    const linkedIds = actor.items
        ?.filter((item) => item.type === "category-effect" &&
        String(item.getFlag?.(SYSTEM_ID, ABILITY_PARENT_FLAG) ?? "") === abilityId)
        .map((item) => item.id)
        .filter(Boolean) ?? [];
    if (!linkedIds.length)
        return;
    await actor.deleteEmbeddedDocuments("Item", linkedIds);
};
Hooks.once("init", () => {
    console.log(`${SYSTEM_ID} | Initializing system`);
    // Ganchos de cartões do chat registrados cedo: o histórico renderiza antes do "ready".
    setupCheckChatInteractions();
    setupAbilityCastChatInteractions();
    setupDamageCardInteractions();
    loadTemplates([
        `systems/${SYSTEM_ID}/templates/actors/partials/left-column.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/header.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/nav-tabs.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/components/section-header.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/components/item-row.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/components/item-row-actions.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/components/death-tracker.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/main.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/actions.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/inventory.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/abilities.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/personal.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/advancements.hbs`,
        `systems/${SYSTEM_ID}/templates/actors/partials/tabs/effects.hbs`,
        `systems/${SYSTEM_ID}/templates/items/partials/header.hbs`,
        `systems/${SYSTEM_ID}/templates/items/partials/weapon.hbs`,
        `systems/${SYSTEM_ID}/templates/items/partials/ability.hbs`,
        `systems/${SYSTEM_ID}/templates/items/partials/ability-category.hbs`,
        `systems/${SYSTEM_ID}/templates/items/partials/non-weapon.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/_meta-header.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/_tag-list.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/feat.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/inventory-item.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/check.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/damage.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/cast.hbs`,
        `systems/${SYSTEM_ID}/templates/chat/cards/notice.hbs`
    ]);
    // Iniciativa: d20 + Atenção, com desempate por Atenção e PJ antes de PN (livro, Cap. 6).
    // Condições do livro como efeitos de status; combate com início/fim de turno automáticos.
    registerStatusEffects();
    CONFIG.Combat.documentClass = RMRPGCombat;
    registerConditionHooks();
    registerHpThresholdHooks();
    CONFIG.Combat.initiative = {
        formula: INITIATIVE_FORMULA,
        decimals: INITIATIVE_DECIMALS
    };
    registerTagLabelHelper();
    // Modelos de dados (substituem o template.json, obrigatório para o v14).
    registerDataModels();
    CONFIG.Actor.documentClass = RMRPGActor;
    CONFIG.Item.documentClass = RMRPGItem;
    unregisterSheet(ActorDocument, "core", ActorSheetV1);
    registerSheet(ActorDocument, SYSTEM_ID, RMRPGActorSheet, {
        makeDefault: true,
        label: "RMRPG.Sheets.Actor"
    });
    unregisterSheet(ItemDocument, "core", ItemSheetV1);
    registerSheet(ItemDocument, SYSTEM_ID, RMRPGItemSheet, {
        makeDefault: true,
        label: "RMRPG.Sheets.Item"
    });
    game.settings.register(SYSTEM_ID, "punkCityTheme", {
        name: "RMRPG.Settings.PunkCity.Name",
        hint: "RMRPG.Settings.PunkCity.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: false,
        onChange: (value) => {
            applyPunkCityTheme(Boolean(value));
            const windows = (ui.windows ?? {});
            for (const app of Object.values(windows)) {
                if (app?.render) {
                    app.render(false);
                }
            }
        }
    });
    registerMigrationSetting();
    game.settings.register(SYSTEM_ID, CONDITION_AUTOMATION_SETTING, {
        name: "RMRPG.Settings.ConditionAutomation.Name",
        hint: "RMRPG.Settings.ConditionAutomation.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: true
    });
    game.settings.register(SYSTEM_ID, ENCUMBRANCE_SETTING, {
        name: "RMRPG.Settings.Encumbrance.Name",
        hint: "RMRPG.Settings.Encumbrance.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: true,
        onChange: () => {
            // Recalcula todos os atores e redesenha as fichas abertas.
            for (const actor of game.actors?.contents ?? []) {
                actor.prepareData();
                actor.sheet?.rendered && actor.sheet.render(false);
            }
        }
    });
    game.settings.register(SYSTEM_ID, "gmSecretTargetInfo", {
        name: "RMRPG.Settings.GMSecretTargetInfo.Name",
        hint: "RMRPG.Settings.GMSecretTargetInfo.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: false
    });
});
Hooks.once("setup", () => {
    console.log(`${SYSTEM_ID} | Setup complete`);
});
Hooks.once("ready", () => {
    console.log(`${SYSTEM_ID} | Ready`);
    applyPunkCityTheme(Boolean(game.settings.get(SYSTEM_ID, "punkCityTheme")));
    registerDamageSocket();
    registerConditionSocket();
    void runPendingMigrations();
});
Hooks.on("updateItem", (item) => {
    void syncAbilitiesForCategoryEffect(item);
});
Hooks.on("createItem", (item) => {
    void syncAbilitiesForCategoryEffect(item);
});
Hooks.on("deleteItem", (item) => {
    void syncAbilitiesForCategoryEffect(item);
    void deleteLinkedCategoryEffectsForAbility(item);
});
