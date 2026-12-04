import { SYSTEM_ID } from "../../constants.js";
import { ActorSheetV1, ActorSheetV2, HandlebarsApplicationMixin } from "../../foundry/compat.js";
import { wrapDom } from "../../ui/dom.js";
import { applySheetTheme } from "../../ui/theme.js";
import { bindSheetTabs } from "../../ui/tabs.js";
import { bindMobileActorSheet } from "../../ui/mobile-sheet.js";
import { enrichActorContext } from "../shared/enrich.js";
import { submitV2Form } from "../shared/v2-form.js";
import { safeStep } from "../shared/safe-step.js";
import { buildActorContext } from "./context.js";
import { activateActorListeners } from "./listeners.js";
import { collapseCustomSkills } from "./submit.js";
export const ACTOR_SHEET_BODY = `systems/${SYSTEM_ID}/templates/actors/actor-sheet-body.hbs`;
const ACTOR_SHEET_V1_TEMPLATE = `systems/${SYSTEM_ID}/templates/actors/actor-sheet.hbs`;
const ACTOR_TAB_DEFAULTS = { primary: "main" };
/**
 * Ficha de ator ApplicationV2 (padrão no Foundry v13/v14).
 * Os mesmos templates, contexto e listeners da ficha clássica; muda só a "casca".
 */
export const createActorSheetV2 = () => {
    if (!ActorSheetV2 || !HandlebarsApplicationMixin)
        return null;
    const Base = HandlebarsApplicationMixin(ActorSheetV2);
    return class RMRPGActorSheetV2 extends Base {
        static DEFAULT_OPTIONS = {
            classes: ["rmrpg", "sheet", "actor", "rmrpg-v2"],
            position: { width: 1180, height: 780 },
            window: { resizable: true },
            form: { submitOnChange: true, closeOnSubmit: false }
        };
        static PARTS = {
            sheet: {
                template: ACTOR_SHEET_BODY,
                scrollable: [".sheet-body", ".left-column", ".tab[data-group='primary']"]
            }
        };
        equipmentOpenState = {};
        tabGroups = { ...ACTOR_TAB_DEFAULTS };
        async _prepareContext(options) {
            const base = await super._prepareContext(options);
            const actor = this.actor;
            const context = Object.assign(base ?? {}, {
                actor,
                document: actor,
                owner: Boolean(actor?.isOwner),
                limited: Boolean(actor?.limited),
                editable: Boolean(this.isEditable),
                isV2Sheet: true
            });
            await buildActorContext(this, context);
            await enrichActorContext(actor, context);
            return context;
        }
        async _onRender(context, options) {
            await super._onRender?.(context, options);
            const root = this.element;
            safeStep("abas", () => bindSheetTabs(root, this.tabGroups, ACTOR_TAB_DEFAULTS));
            safeStep("ações da ficha", () => activateActorListeners(this, wrapDom(root)));
            safeStep("tema", () => applySheetTheme(this));
            safeStep("celular", () => bindMobileActorSheet(root));
        }
        _processFormData(_event, _form, formData) {
            const flat = { ...(formData?.object ?? {}) };
            collapseCustomSkills(this.actor, flat);
            return foundry.utils.expandObject(flat);
        }
        /** Salva o formulário antes de ações que mexem em listas (usado por saveSheetForm). */
        async saveForm() {
            await submitV2Form(this);
        }
    };
};
/**
 * Ficha clássica (Application V1). Fica registrada como alternativa, não padrão,
 * para o caso de algum módulo ou mudança do Foundry quebrar a V2.
 */
export const createActorSheetV1 = () => {
    if (!ActorSheetV1)
        return null;
    return class RMRPGActorSheetV1 extends ActorSheetV1 {
        equipmentOpenState = {};
        static get defaultOptions() {
            return foundry.utils.mergeObject(super.defaultOptions, {
                classes: ["rmrpg", "sheet", "actor", "rmrpg-v1"],
                width: 1180,
                height: 780,
                tabs: [{ navSelector: ".tabs", contentSelector: ".sheet-body", initial: "main" }]
            });
        }
        get template() {
            return ACTOR_SHEET_V1_TEMPLATE;
        }
        render(force = false, options = {}) {
            applySheetTheme(this);
            return super.render(force, options);
        }
        async _updateObject(event, formData) {
            collapseCustomSkills(this.actor, formData);
            return super._updateObject.call(this, event, formData);
        }
        async getData(options = {}) {
            const context = await super.getData(options);
            context.isV2Sheet = false;
            await buildActorContext(this, context);
            await enrichActorContext(this.actor, context);
            return context;
        }
        activateListeners(html) {
            super.activateListeners(html);
            applySheetTheme(this);
            activateActorListeners(this, wrapDom(html));
            bindMobileActorSheet(wrapDom(html).get(0));
        }
    };
};
