import { SYSTEM_ID } from "../../constants.js";
import { HandlebarsApplicationMixin, ItemSheetV1, ItemSheetV2 } from "../../foundry/compat.js";
import { syncAbilitiesForCategoryEffect } from "../../abilities/category-effects.js";
import { wrapDom } from "../../ui/dom.js";
import { applySheetTheme } from "../../ui/theme.js";
import { bindSheetTabs } from "../../ui/tabs.js";
import { bindMobileItemSheet } from "../../ui/mobile-sheet.js";
import { enrichItemContext } from "../shared/enrich.js";
import { submitV2Form } from "../shared/v2-form.js";
import { safeStep } from "../shared/safe-step.js";
import { buildItemContext } from "./context.js";
import { activateItemListeners } from "./listeners.js";
import { transformItemSubmit } from "./submit.js";

export const ITEM_SHEET_BODY = `systems/${SYSTEM_ID}/templates/items/item-sheet-body.hbs`;
const ITEM_SHEET_V1_TEMPLATE = `systems/${SYSTEM_ID}/templates/items/item-sheet.hbs`;
const ITEM_TAB_DEFAULTS = { weapon: "description", ability: "description" };

const SCROLL_SELECTORS = [
  ".sheet-body",
  ".weapon-tab-content > .tab[data-tab='details']",
  ".ability-tab-content > .tab[data-tab='details']",
  ".ability-tab-content > .tab[data-tab='additional-settings']"
];

/** Ficha de item ApplicationV2 (padrão no Foundry v13/v14). */
export const createItemSheetV2 = (): any => {
  if (!ItemSheetV2 || !HandlebarsApplicationMixin) return null;
  const Base = HandlebarsApplicationMixin(ItemSheetV2);

  return class RMRPGItemSheetV2 extends Base {
    static DEFAULT_OPTIONS = {
      classes: ["rmrpg", "sheet", "item", "rmrpg-v2"],
      position: { width: 620, height: 620 },
      window: { resizable: true },
      form: { submitOnChange: true, closeOnSubmit: false }
    };

    static PARTS = {
      sheet: { template: ITEM_SHEET_BODY, scrollable: SCROLL_SELECTORS }
    };

    tabGroups: Record<string, string> = { ...ITEM_TAB_DEFAULTS };

    async _prepareContext(options: any) {
      const base = await super._prepareContext(options);
      const item = (this as any).item;
      const context = Object.assign(base ?? {}, {
        item,
        document: item,
        owner: Boolean(item?.isOwner),
        editable: Boolean((this as any).isEditable),
        isV2Sheet: true
      });
      await buildItemContext(this, context);
      await enrichItemContext(item, context);
      return context;
    }

    async _onRender(context: any, options: any) {
      await super._onRender?.(context, options);
      const root = (this as any).element as HTMLElement;
      safeStep("abas", () => bindSheetTabs(root, this.tabGroups, ITEM_TAB_DEFAULTS));
      safeStep("ações da ficha", () => activateItemListeners(this, wrapDom(root)));
      safeStep("tema", () => applySheetTheme(this));
      safeStep("celular", () => bindMobileItemSheet(root));
    }

    _processFormData(_event: Event, _form: HTMLFormElement, formData: any) {
      const expanded = foundry.utils.expandObject({ ...(formData?.object ?? {}) });
      return transformItemSubmit((this as any).item, expanded);
    }

    async _processSubmitData(event: Event, form: HTMLFormElement, submitData: any, options?: any) {
      const result = await super._processSubmitData(event, form, submitData, options);
      const item = (this as any).item;
      if (item?.type === "category-effect") await syncAbilitiesForCategoryEffect(item);
      return result;
    }

    async saveForm() {
      await submitV2Form(this);
    }
  };
};

/** Ficha de item clássica (Application V1), registrada como alternativa. */
export const createItemSheetV1 = (): any => {
  if (!ItemSheetV1) return null;

  return class RMRPGItemSheetV1 extends ItemSheetV1 {
    _pendingScrollPositions: Record<string, number> = {};

    static get defaultOptions() {
      return foundry.utils.mergeObject(super.defaultOptions, {
        classes: ["rmrpg", "sheet", "item", "rmrpg-v1"],
        width: 620,
        height: 620,
        scrollY: SCROLL_SELECTORS,
        tabs: [
          { navSelector: ".weapon-tabs", contentSelector: ".weapon-tab-content", initial: "description" },
          { navSelector: ".ability-tabs", contentSelector: ".ability-tab-content", initial: "description" }
        ]
      });
    }

    get template() {
      return ITEM_SHEET_V1_TEMPLATE;
    }

    _captureScrollPositions() {
      const root = wrapDom((this as any).element).get(0);
      if (!root) return;
      const next: Record<string, number> = {};
      for (const selector of SCROLL_SELECTORS) {
        const element = root.querySelector(selector) as HTMLElement | null;
        if (element) next[selector] = Number(element.scrollTop ?? 0);
      }
      this._pendingScrollPositions = next;
    }

    _restoreScrollPositions(html: JQuery) {
      const root = wrapDom(html).get(0);
      if (!root) return;
      for (const [selector, top] of Object.entries(this._pendingScrollPositions)) {
        const element = root.querySelector(selector) as HTMLElement | null;
        if (element) element.scrollTop = Number(top ?? 0);
      }
    }

    render(force = false, options = {}) {
      this._captureScrollPositions();
      applySheetTheme(this);
      return super.render(force, options);
    }

    activateListeners(html: JQuery) {
      super.activateListeners(html);
      applySheetTheme(this);
      this._restoreScrollPositions(html);
      activateItemListeners(this, wrapDom(html));
      bindMobileItemSheet(wrapDom(html).get(0));
    }

    async _updateObject(event: Event, formData: Record<string, any>) {
      const expanded = transformItemSubmit((this as any).item, foundry.utils.expandObject(formData));
      const result = await (super._updateObject as any).call(this, event, expanded);
      const item = (this as any).item;
      if (item?.type === "category-effect") await syncAbilitiesForCategoryEffect(item);
      return result;
    }

    async getData(options = {}) {
      const context = await super.getData(options);
      context.isV2Sheet = false;
      await buildItemContext(this, context);
      await enrichItemContext((this as any).item, context);
      return context;
    }
  };
};
