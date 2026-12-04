// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { bindDataActions, getTabContentRoot } from "../src/ui/events/data-action-router";
import { getOwnedItemFromEvent } from "../src/ui/items/owned-item-actions";

const buildSheet = () => {
  document.body.innerHTML = `
    <form class="rmrpg-sheet">
      <nav class="tabs"><a class="item" data-tab="abilities">A</a></nav>
      <section class="sheet-body">
        <div class="tab" data-group="primary" data-tab="abilities">
          <div class="ability-row" data-id="abc">
            <button type="button" data-action="ability-cast" data-id="abc"><span class="label">Conjurar</span></button>
          </div>
          <button type="button" class="add-ability" data-action="add-ability">Adicionar</button>
        </div>
      </section>
    </form>`;
  return document.querySelector("form") as HTMLElement;
};

describe("delegação de cliques na ficha (regressão da Etapa 2.5)", () => {
  it("encontra o conteúdo da aba e não o link de navegação", () => {
    const root = getTabContentRoot(buildSheet(), "abilities");
    expect(root?.classList.contains("tab")).toBe(true);
    expect(root?.tagName).toBe("DIV");
  });

  it("dispara 'Adicionar Habilidade' e 'Conjurar' e resolve o item clicado", async () => {
    const form = buildSheet();
    const root = getTabContentRoot(form, "abilities") as HTMLElement;
    const actor = { items: new Map([["abc", { id: "abc", name: "Raio" }]]) };
    const added = vi.fn();
    const cast = vi.fn();

    bindDataActions(root, {
      "add-ability": () => added(),
      "ability-cast": (event, trigger) => cast(getOwnedItemFromEvent(actor, event, trigger)?.name)
    });

    (form.querySelector(".add-ability") as HTMLElement).click();
    (form.querySelector(".label") as HTMLElement).click();
    await Promise.resolve();

    expect(added).toHaveBeenCalledTimes(1);
    expect(cast).toHaveBeenCalledWith("Raio");
  });

  it("resolve o item mesmo sem o disparador (clique em elemento interno)", () => {
    buildSheet();
    const actor = { items: new Map([["abc", { id: "abc" }]]) };
    const inner = document.querySelector(".label") as HTMLElement;
    const event = { target: inner, currentTarget: document.querySelector(".tab") } as unknown as Event;
    expect(getOwnedItemFromEvent(actor, event)?.id).toBe("abc");
  });
});
