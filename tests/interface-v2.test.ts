// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DomQuery, firstElement, wrapDom } from "../src/ui/dom";
import { bindSheetTabs } from "../src/ui/tabs";
import { collapseCustomSkills } from "../src/sheets/actor/submit";
import { saveSheetForm } from "../src/sheets/shared/save-form";

beforeEach(() => {
  (globalThis as any).foundry = {
    utils: {
      setProperty: (object: any, path: string, value: unknown) => {
        const parts = path.split(".");
        let target = object;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts[parts.length - 1]] = value;
        return true;
      }
    }
  };
});

describe("DomQuery (substitui o jQuery nas fichas)", () => {
  it("embrulha HTMLElement, listas e objetos tipo jQuery", () => {
    document.body.innerHTML = `<div id="a"><span class="x">1</span><span class="x">2</span></div>`;
    const root = document.getElementById("a") as HTMLElement;
    expect(wrapDom(root).find(".x").length).toBe(2);
    expect(wrapDom({ 0: root, length: 1 }).find(".x").length).toBe(2);
    expect(firstElement(wrapDom(root))).toBe(root);
    expect(wrapDom(null).length).toBe(0);
  });

  it("on() direto: currentTarget é o elemento; retornar false cancela", () => {
    document.body.innerHTML = `<button id="b">ok</button>`;
    const button = document.getElementById("b") as HTMLElement;
    let current: unknown = null;
    wrapDom(button).on("click", (event: any) => {
      current = event.currentTarget;
      return false;
    });
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    expect(current).toBe(button);
    expect(event.defaultPrevented).toBe(true);
  });

  it("on() com seletor (delegação): currentTarget é o elemento que casou", () => {
    document.body.innerHTML = `<ul id="l"><li class="tag-suggestion" data-name="leve"><b>Leve</b></li></ul>`;
    const list = new DomQuery(document.getElementById("l"));
    const names: string[] = [];
    list.on("click", ".tag-suggestion", (event: any) => {
      event.preventDefault();
      names.push(event.currentTarget.dataset.name);
    });
    (document.querySelector("b") as HTMLElement).click();
    (document.getElementById("l") as HTMLElement).click();
    expect(names).toEqual(["leve"]);
  });

  it("val, attr, removeAttr, toggleClass", () => {
    document.body.innerHTML = `<input id="i" value="3" data-x="1" />`;
    const input = wrapDom(document.getElementById("i"));
    expect(input.val()).toBe("3");
    input.val("7");
    expect(input.val()).toBe("7");
    input.removeAttr("data-x");
    expect(input.attr("data-x")).toBeUndefined();
    input.toggleClass("on", true);
    expect(input.hasClass("on")).toBe(true);
  });
});

describe("abas próprias (V1 e V2)", () => {
  const build = () => {
    document.body.innerHTML = `
      <div class="rmrpg-sheet">
        <nav class="tabs" data-group="primary">
          <a class="item" data-tab="main">P</a><a class="item" data-tab="effects">E</a>
        </nav>
        <div class="tab" data-group="primary" data-tab="main">principal</div>
        <div class="tab" data-group="primary" data-tab="effects">efeitos</div>
      </div>`;
    return document.querySelector(".rmrpg-sheet") as HTMLElement;
  };

  it("ativa a aba padrão e troca ao clicar, guardando o estado", () => {
    const root = build();
    const state: Record<string, string> = {};
    bindSheetTabs(root, state, { primary: "main" });
    expect(root.querySelector(".tab[data-tab='main']")?.classList.contains("active")).toBe(true);
    (root.querySelector("a[data-tab='effects']") as HTMLElement).click();
    expect(state.primary).toBe("effects");
    expect(root.querySelector(".tab[data-tab='effects']")?.classList.contains("active")).toBe(true);
    expect(root.querySelector(".tab[data-tab='main']")?.classList.contains("active")).toBe(false);
  });

  it("restaura a aba guardada após re-render e ignora aba inexistente", () => {
    const state: Record<string, string> = { primary: "effects" };
    bindSheetTabs(build(), state, { primary: "main" });
    expect(document.querySelector(".tab[data-tab='effects']")?.classList.contains("active")).toBe(true);

    const missing: Record<string, string> = { primary: "advancements" };
    bindSheetTabs(build(), missing, { primary: "main" });
    expect(missing.primary).toBe("main");
  });
});

describe("envio de formulário", () => {
  it("Treinamentos personalizados viram uma lista completa", () => {
    const actor = { _source: { system: { player: { skills: { custom: [{ name: "Pilotar", trained: false }] } } } } };
    const data: Record<string, unknown> = {
      "system.player.skills.custom.0.trained": true,
      "system.player.skills.custom.1.name": "Hackear",
      name: "Herói"
    };
    collapseCustomSkills(actor, data);
    expect(data["system.player.skills.custom"]).toEqual([
      { name: "Pilotar", trained: true },
      { name: "Hackear" }
    ]);
    expect(data.name).toBe("Herói");
    expect(Object.keys(data).some((key) => key.startsWith("system.player.skills.custom."))).toBe(false);
  });

  it("saveSheetForm usa saveForm (V2) ou _onSubmit (V1)", async () => {
    const v2 = { saveForm: vi.fn(async () => undefined) };
    await saveSheetForm(v2);
    expect(v2.saveForm).toHaveBeenCalledOnce();

    const v1 = { _onSubmit: vi.fn(async () => undefined) };
    await saveSheetForm(v1);
    expect(v1._onSubmit).toHaveBeenCalledWith(expect.any(Event), { preventClose: true, preventRender: true });
  });
});

describe("tema Punk City nas fichas", () => {
  it("não quebra quando as opções da ficha V2 são somente-leitura (regressão Etapa 7)", async () => {
    const { applySheetTheme } = await import("../src/ui/theme");
    (globalThis as any).game = { settings: { get: () => true } };
    document.body.innerHTML = `<form id="sheet"></form>`;
    const element = document.getElementById("sheet") as HTMLElement;
    const options = Object.freeze({ classes: Object.freeze(["rmrpg", "sheet"]) });
    const sheet = { options, element };
    expect(() => applySheetTheme(sheet)).not.toThrow();
    expect(element.classList.contains("punk-city")).toBe(true);

    const v1 = { options: { classes: ["rmrpg"] }, element };
    applySheetTheme(v1);
    expect(v1.options.classes).toContain("punk-city");
  });
});

describe("diálogos DialogV2", () => {
  it("nunca passa opções com valor undefined (regressão: rolagens não abriam)", async () => {
    vi.resetModules();
    const calls: any[] = [];
    const hasUndefined = (value: any): boolean =>
      value !== null && typeof value === "object" && !Array.isArray(value)
        ? Object.values(value).some((entry) => entry === undefined || hasUndefined(entry))
        : false;
    (globalThis as any).game = { i18n: { localize: (key: string) => key } };
    (globalThis as any).foundry = {
      applications: { api: { DialogV2: { wait: async (options: any) => (calls.push(options), null) } } }
    };
    const { openFormDialog } = await import("../src/ui/dialogs/form-dialog");
    await openFormDialog({ title: "Teste", content: "<form><input name='x'></form>" });
    await openFormDialog({ title: "Largo", content: "<p>ok</p>", width: 480 });
    expect(calls).toHaveLength(2);
    expect(calls.some(hasUndefined)).toBe(false);
    expect(calls[0].position).toBeUndefined();
    expect("position" in calls[0]).toBe(false);
    expect(calls[1].position).toEqual({ width: 480 });
    expect(calls[0].content).not.toContain("<form");
  });
});
