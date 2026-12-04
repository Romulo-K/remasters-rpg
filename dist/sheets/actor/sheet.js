import { SYSTEM_ID } from "../../constants.js";
import { ActorSheetV1 } from "../../foundry/compat.js";
import { buildActorContext } from "./context.js";
import { applyThemeClass } from "./theme.js";
import { activateActorListeners } from "./listeners.js";
export class RMRPGActorSheet extends ActorSheetV1 {
    equipmentOpenState = {};
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            classes: ["rmrpg", "sheet", "actor"],
            width: 1180,
            height: 780,
            tabs: [
                {
                    navSelector: ".tabs",
                    contentSelector: ".sheet-body",
                    initial: "main"
                }
            ]
        });
    }
    render(force = false, options = {}) {
        applyThemeClass(this);
        return super.render(force, options);
    }
    /**
     * Treinamentos personalizados são uma lista: o formulário envia "custom.0.trained" etc.
     * O modelo de dados troca listas inteiras, então montamos a lista completa antes de salvar.
     */
    async _updateObject(event, formData) {
        const prefix = "system.player.skills.custom.";
        const keys = Object.keys(formData).filter((key) => key.startsWith(prefix));
        if (keys.length) {
            const current = this.actor?._source?.system?.player?.skills?.custom;
            const custom = Array.isArray(current) ? current.map((entry) => ({ ...entry })) : [];
            for (const key of keys) {
                const [rawIndex, ...rest] = key.slice(prefix.length).split(".");
                const index = Number(rawIndex);
                if (!Number.isInteger(index) || index < 0 || !rest.length)
                    continue;
                custom[index] ??= {};
                foundry.utils.setProperty(custom[index], rest.join("."), formData[key]);
                delete formData[key];
            }
            formData["system.player.skills.custom"] = custom;
        }
        return super._updateObject.call(this, event, formData);
    }
    get template() {
        return `systems/${SYSTEM_ID}/templates/actors/actor-sheet.hbs`;
    }
    async getData(options = {}) {
        const context = await super.getData(options);
        return buildActorContext(this, context);
    }
    activateListeners(html) {
        super.activateListeners(html);
        applyThemeClass(this);
        activateActorListeners(this, html);
    }
}
