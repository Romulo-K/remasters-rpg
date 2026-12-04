// @vitest-environment jsdom
/** Etapa 14: fichas de item, diálogos de teste/dano e cartões de chat no celular. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bindRowTapToggle, foldSection } from "../src/ui/dialogs/mobile-dialog";
import { bindMobileItemSheet, swipeDirection } from "../src/ui/mobile-sheet";

const ROOT = join(__dirname, "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

beforeEach(() => {
  (globalThis as any).game = { i18n: { localize: (key: string) => key } };
  document.body.innerHTML = "";
});

describe("seções recolhíveis dos diálogos", () => {
  it("no celular começa fechada; no computador fica aberta (e o título some pelo CSS)", () => {
    expect(foldSection("Adicionar", "<p>x</p>", true)).toMatch(/^<details class="rmrpg-fold"><summary/);
    expect(foldSection("Adicionar", "<p>x</p>", false)).toMatch(/^<details class="rmrpg-fold" open><summary/);
    expect(foldSection("Adicionar", "<p>x</p>", false)).toContain("<p>x</p></details>");
  });

  it("o CSS esconde o título da seção e o total no computador", () => {
    const dialogs = read("scss/components/dialogs/_index.scss");
    expect(dialogs).toMatch(/\.rmrpg-fold > \.rmrpg-fold-summary,\s*\.rmrpg-roll-total \{\s*display: none;/);
  });
});

describe("tocar na linha liga/desliga o modificador", () => {
  const setup = (mobile: boolean) => {
    document.body.innerHTML = `<div id="d"><table><tbody id="modifier-table">
      <tr><td class="rmrpg-roll-name">Corpo</td><td><input type="checkbox" class="modifier-toggle" /></td></tr>
      <tr><td class="rmrpg-roll-name">Travado</td><td><input type="checkbox" disabled /></td></tr>
    </tbody></table></div>`;
    const root = document.getElementById("d")!;
    const changes: boolean[] = [];
    root.querySelectorAll("input").forEach((box) => box.addEventListener("change", () => changes.push((box as HTMLInputElement).checked)));
    bindRowTapToggle(root, "#modifier-table tr", () => mobile);
    return { root, changes };
  };

  it("no celular, o toque na linha alterna o interruptor e avisa o diálogo (change)", () => {
    const { root, changes } = setup(true);
    root.querySelector<HTMLElement>(".rmrpg-roll-name")!.click();
    expect(changes).toEqual([true]);
    root.querySelector<HTMLElement>(".rmrpg-roll-name")!.click();
    expect(changes).toEqual([true, false]);
  });

  it("não alterna interruptor desabilitado, nem no computador, nem quando o toque é no próprio campo", () => {
    const { root, changes } = setup(true);
    root.querySelectorAll<HTMLElement>(".rmrpg-roll-name")[1].click();
    expect(changes).toEqual([]);
    const desktop = setup(false);
    desktop.root.querySelector<HTMLElement>(".rmrpg-roll-name")!.click();
    expect(desktop.changes).toEqual([]);
  });

  it("os diálogos de teste e de dano usam o total, as seções recolhíveis e o toque na linha", () => {
    const roll = read("src/sheets/player/rolls/dialog.ts");
    expect(roll).toContain('data-role="roll-total"');
    expect(roll).toContain("foldSection(");
    expect(roll).toContain('bindRowTapToggle(html.get(0), "#modifier-table tr")');
    const damage = read("src/sheets/player/rolls/damage-dialog.ts");
    expect(damage.match(/foldSection\(/g)?.length).toBe(2);
    expect(damage).toContain('bindRowTapToggle(html.get(0), ".rmrpg-damage-dialog-row")');
  });
});

describe("ficha de item no celular", () => {
  const sheetHtml = (mobile: boolean) => `
    <div class="rmrpg-sheet rmrpg-item-sheet${mobile ? " is-mobile" : ""}">
      <section class="sheet-body">
        <nav class="ability-tabs tabs" data-group="ability">
          <a class="item active" data-tab="description">Descrição</a>
          <a class="item" data-tab="details">Detalhes</a>
        </nav>
        <div class="tab active" data-group="ability" data-tab="description"></div>
        <div class="tab" data-group="ability" data-tab="details"></div>
      </section>
    </div>`;

  const touch = (el: HTMLElement, type: string, x: number) => {
    const event = new Event(type, { bubbles: true, cancelable: true }) as any;
    const point = [{ clientX: x, clientY: 100 }];
    event.touches = type === "touchend" ? [] : point;
    event.changedTouches = point;
    el.dispatchEvent(event);
  };

  it("deslizar o dedo para a esquerda vai para a próxima aba (Detalhes)", () => {
    document.body.innerHTML = `<div class="application">${sheetHtml(true)}</div>`;
    const root = document.querySelector<HTMLElement>(".application")!;
    const clicked: string[] = [];
    root.querySelectorAll<HTMLElement>("nav .item").forEach((item) => item.addEventListener("click", () => clicked.push(item.dataset.tab!)));
    bindMobileItemSheet(root);
    const body = root.querySelector<HTMLElement>(".sheet-body .tab")!;
    expect(swipeDirection(-200, 0, 100)).toBe(1);
    touch(body, "touchstart", 300);
    touch(body, "touchend", 80);
    expect(clicked).toEqual(["details"]);
  });

  it("fora do modo celular não liga nada", () => {
    document.body.innerHTML = `<div class="application">${sheetHtml(false)}</div>`;
    const root = document.querySelector<HTMLElement>(".application")!;
    const spy = vi.fn();
    root.querySelectorAll<HTMLElement>("nav .item").forEach((item) => item.addEventListener("click", spy));
    bindMobileItemSheet(root);
    const body = root.querySelector<HTMLElement>(".sheet-body .tab")!;
    touch(body, "touchstart", 300);
    touch(body, "touchend", 80);
    expect(spy).not.toHaveBeenCalled();
  });

  it("as fichas de item ligam o modo celular nas duas versões (V2 e clássica)", () => {
    const sheet = read("src/sheets/item/sheet.ts");
    expect(sheet.match(/bindMobileItemSheet\(/g)?.length).toBe(2);
  });
});

describe("cartões de chat", () => {
  it("as regras dos cartões têm prioridade de id para vencer o Swipe, sem !important", () => {
    const chat = read("scss/components/chat/_index.scss");
    expect(chat).toContain('$guard: ":is(*, #rmrpg-chat-guard)"');
    expect(chat).not.toMatch(/^\.chat-message \.message-content \{/m);
    const css = read("dist/remasters-rpg.css");
    expect(css).toContain(".chat-message .message-content:is(*, #rmrpg-chat-guard) .rmrpg-check-card");
    expect(css).toMatch(/:is\(#rmrpg-chat-guard, \.rmrpg-check-card[^)]*\) :where\(div, span/);
    for (const file of ["attacks", "ability-rules", "progression"]) {
      expect(read(`scss/components/${file}/_index.scss`), file).toContain("#{$chat-guard}");
    }
  });

  it("no celular os botões dos cartões têm área de toque grande e o espaçamento extra do Swipe sai", () => {
    const mobile = read("scss/components/mobile/_index.scss");
    expect(mobile).toContain(".chat-message .message-content:is(*, #rmrpg-chat-guard) {");
    expect(mobile).toMatch(/:is\(#\{\$chat-cards\}\) :is\(button, \[data-action\]\):not\(input\) \{\s*min-height: \$touch;/);
    expect(mobile).toContain("html & :where(.application.rmrpg, #{$chat-cards}) *");
  });
});
