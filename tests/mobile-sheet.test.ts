// @vitest-environment jsdom
/** Ficha de celular (Etapa 13): gestos, aba Rápido, menu de toque longo e marcação. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  LONG_PRESS_MS,
  bindMobileActorSheet,
  buildQuickTab,
  goToTab,
  neighborTab,
  openRowMenu,
  rowMenuEntries,
  rowMenuTitle,
  swipeDirection
} from "../src/ui/mobile-sheet";

const ROOT = join(__dirname, "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const SHEET = `
<div class="rmrpg-sheet rmrpg-actor-sheet is-mobile">
  <div class="mobile-status"><button type="button" class="ms-init" data-proxy="[data-action='roll-derived'][data-derived='iniciativa']">+4</button></div>
  <header class="sheet-header">
    <section class="stat-tile initiative-card"><button type="button" data-action="roll-derived" data-derived="iniciativa"><i class="fas fa-dice-d20"></i> Iniciativa +4</button></section>
  </header>
  <div class="sheet-columns">
    <aside class="left-column">
      <section class="reiki-card"><h3 data-action="roll-reiki" role="button">Cargas de Reiki</h3></section>
    </aside>
    <section class="right-column">
      <nav class="tabs sheet-tabs" data-group="primary">
        <a class="item active" data-tab="main">Principal</a>
        <a class="item" data-tab="quick">Rápido</a>
        <a class="item" data-tab="actions">Ações</a>
      </nav>
      <section class="sheet-body">
        <div class="tab active" data-group="primary" data-tab="main">
          <div class="skill-row">
            <button type="button" data-action="roll-skill" aria-label="Rolar Atletismo"><span class="skill-label-text">Atletismo</span> +4</button>
            <select class="skill-attribute-select"><option>corpo</option></select>
            <input class="skill-trained-toggle" type="checkbox" checked />
          </div>
        </div>
        <div class="tab quick-tab" data-group="primary" data-tab="quick"><div class="quick-content"></div></div>
        <div class="tab" data-group="primary" data-tab="actions">
          <div class="action-item-row attack-item-row">
            <span class="action-item-name">Katana</span>
            <div class="attack-actions">
              <button type="button" class="attack-btn attack-btn-primary" data-action="roll-attack" data-id="k1">Atacar +8</button>
              <button type="button" class="attack-btn attack-btn-damage" data-action="roll-damage" data-id="k1">Dano</button>
            </div>
          </div>
        </div>
        <div class="equipment-row ability-row">
          <button type="button" class="item-name" data-action="item-toggle-details">Rajada Explosiva</button>
          <span class="item-cost">12</span>
          <button type="button" class="ability-cast" data-action="ability-cast" data-id="a1">Conjurar habilidade</button>
          <button type="button" class="item-edit" data-action="item-open" aria-label="Editar habilidade"><i class="fas fa-pen"></i></button>
          <button type="button" class="item-delete" data-action="item-delete" aria-label="Excluir habilidade"><i class="fas fa-trash"></i></button>
          <button type="button" data-action="item-disabled" aria-label="Indisponível" disabled></button>
          <div class="item-details"><button type="button" data-action="inner" aria-label="Dentro dos detalhes"></button></div>
        </div>
      </section>
    </section>
  </div>
</div>`;

// O jsdom não tem PointerEvent: um MouseEvent com pointerType basta para o código.
const pointer = (type: string, init: { pointerType: string; clientX?: number; clientY?: number }) => {
  const event = new MouseEvent(type, { bubbles: true, clientX: init.clientX ?? 0, clientY: init.clientY ?? 0 });
  Object.defineProperty(event, "pointerType", { value: init.pointerType });
  return event;
};

let root: HTMLElement;
let clicked: string[];

beforeEach(() => {
  (globalThis as any).game = { i18n: { localize: (key: string) => key } };
  document.body.innerHTML = `<div class="application rmrpg sheet actor">${SHEET}</div>`;
  root = document.querySelector(".application") as HTMLElement;
  clicked = [];
  root.addEventListener("click", (event) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (trigger) clicked.push(String(trigger.dataset.action) + (trigger.dataset.id ? `:${trigger.dataset.id}` : ""));
  });
  // Abas como o controle da ficha faz (src/ui/tabs.ts).
  root.querySelector("nav")!.addEventListener("click", (event) => {
    const item = (event.target as HTMLElement).closest<HTMLElement>("[data-tab]");
    if (!item) return;
    root.querySelectorAll<HTMLElement>("[data-tab]").forEach((el) => el.classList.toggle("active", el.dataset.tab === item.dataset.tab));
  });
});

describe("gestos", () => {
  it("só conta como deslize um gesto rápido, longo e mais horizontal que vertical", () => {
    expect(swipeDirection(-120, 10, 200)).toBe(1);
    expect(swipeDirection(120, -20, 200)).toBe(-1);
    expect(swipeDirection(-40, 0, 200)).toBe(0); // curto
    expect(swipeDirection(-120, 100, 200)).toBe(0); // diagonal: é rolagem
    expect(swipeDirection(-120, 0, 1500)).toBe(0); // lento
  });

  it("anda uma aba por vez, sem dar a volta", () => {
    const tabs = ["main", "quick", "actions"];
    expect(neighborTab(tabs, "main", 1)).toBe("quick");
    expect(neighborTab(tabs, "quick", -1)).toBe("main");
    expect(neighborTab(tabs, "actions", 1)).toBeNull();
    expect(neighborTab(tabs, "main", -1)).toBeNull();
    expect(neighborTab(tabs, "main", 0)).toBeNull();
  });

  it("goToTab troca a aba pela barra e marca o lado da animação", () => {
    expect(goToTab(root, "actions", 1)).toBe(true);
    expect(root.querySelector(".sheet-tabs .item.active")?.getAttribute("data-tab")).toBe("actions");
    expect(root.querySelector(".rmrpg-actor-sheet")!.classList.contains("swipe-from-right")).toBe(true);
    expect(goToTab(root, "inexistente")).toBe(false);
  });
});

describe("menu de toque longo", () => {
  it("lista as ações da linha com rótulo, sem detalhes, desabilitados nem 'mostrar detalhes'", () => {
    const row = root.querySelector(".ability-row")!;
    expect(rowMenuTitle(row)).toBe("Rajada Explosiva");
    const entries = rowMenuEntries(row);
    expect(entries.map((e) => e.label)).toEqual(["Conjurar habilidade", "Editar habilidade", "Excluir habilidade"]);
    expect(entries.map((e) => e.danger)).toEqual([false, false, true]);
    expect(entries[1].icon).toBe("fas fa-pen");
  });

  it("escolher uma opção aciona o botão original e fecha o menu", () => {
    const row = root.querySelector<HTMLElement>(".ability-row")!;
    expect(openRowMenu(root, row)).toBe(true);
    const items = Array.from(root.querySelectorAll<HTMLButtonElement>(".mobile-row-menu-item"));
    expect(items.map((b) => b.textContent)).toEqual(["Conjurar habilidade", "Editar habilidade", "Excluir habilidade", "RMRPG.Mobile.Menu.Cancel"]);
    items[1].click();
    expect(clicked).toContain("item-open");
    expect(root.querySelector(".mobile-row-menu")).toBeNull();
  });

  it("abre ao segurar o dedo e engole o clique que vem ao soltar", () => {
    vi.useFakeTimers();
    bindMobileActorSheet(root);
    const name = root.querySelector<HTMLElement>(".ability-row .item-name")!;
    name.dispatchEvent(pointer("pointerdown", { pointerType: "touch", clientX: 5, clientY: 5 }));
    vi.advanceTimersByTime(LONG_PRESS_MS + 10);
    expect(root.querySelector(".mobile-row-menu")).not.toBeNull();
    name.dispatchEvent(pointer("pointerup", { pointerType: "touch" }));
    root.querySelector<HTMLElement>(".mobile-row-menu")!.click();
    expect(root.querySelector(".mobile-row-menu")).not.toBeNull(); // o clique do soltar não fecha
    vi.useRealTimers();
  });

  it("toque curto ou arrastar o dedo não abre o menu; mouse nunca abre", () => {
    vi.useFakeTimers();
    bindMobileActorSheet(root);
    const row = root.querySelector<HTMLElement>(".ability-row .item-name")!;
    row.dispatchEvent(pointer("pointerdown", { pointerType: "touch", clientX: 0, clientY: 0 }));
    row.dispatchEvent(pointer("pointermove", { pointerType: "touch", clientX: 0, clientY: 40 }));
    vi.advanceTimersByTime(LONG_PRESS_MS + 10);
    row.dispatchEvent(pointer("pointerdown", { pointerType: "mouse" }));
    vi.advanceTimersByTime(LONG_PRESS_MS + 10);
    expect(root.querySelector(".mobile-row-menu")).toBeNull();
    vi.useRealTimers();
  });
});

describe("aba Rápido e barra de status", () => {
  it("monta testes, ataques, habilidades e treinamentos a partir da ficha", () => {
    buildQuickTab(root);
    const titles = Array.from(root.querySelectorAll(".quick-title")).map((el) => el.textContent?.trim());
    expect(titles).toEqual(["RMRPG.Mobile.Quick.Checks", "RMRPG.Mobile.Quick.Attacks", "RMRPG.Mobile.Quick.Abilities", "RMRPG.Mobile.Quick.Skills"]);
    expect(root.querySelector(".quick-card-name")?.textContent).toBe("Katana");
    expect(root.querySelector(".quick-chip.is-trained")?.textContent).toContain("Atletismo");
    expect(root.querySelector(".quick-action.attack-btn-damage")).not.toBeNull();
  });

  it("os botões da aba Rápido e da barra acionam os botões originais (mesmas regras)", () => {
    bindMobileActorSheet(root);
    root.querySelector<HTMLElement>(".quick-action.attack-btn-primary")!.click();
    root.querySelector<HTMLElement>(".ability-cast-proxy")!.click();
    root.querySelector<HTMLElement>(".quick-grid-skills .quick-chip")!.click();
    root.querySelector<HTMLElement>(".ms-init")!.click();
    expect(clicked).toEqual(["roll-attack:k1", "ability-cast:a1", "roll-skill", "roll-derived"]);
  });

  it("não faz nada numa ficha que não está no modo celular", () => {
    root.querySelector(".rmrpg-actor-sheet")!.classList.remove("is-mobile");
    bindMobileActorSheet(root);
    expect(root.querySelector(".quick-content")!.children.length).toBe(0);
  });
});

describe("marcação e CSS", () => {
  it("o template mostra a barra de status, a aba Rápido e o item da barra só no celular", () => {
    const body = read("templates/actors/actor-sheet-body.hbs");
    expect(body).toMatch(/{{#if isMobile}}\s*{{> "systems\/remasters-rpg\/templates\/actors\/partials\/mobile-status.hbs"}}/);
    expect(body).toMatch(/{{#if isMobile}}\s*<div class="tab quick-tab" data-group="primary" data-tab="quick">/);
    expect(read("templates/actors/partials/nav-tabs.hbs")).toMatch(/{{#if isMobile}}\s*<a class="item" data-tab="quick"/);
    const status = read("templates/actors/partials/mobile-status.hbs");
    for (const proxy of ["set-hp", "set-reiki", "use-protagonism", "roll-derived"]) expect(status).toContain(`data-action='${proxy}'`);
    expect(read("src/system.ts")).toContain("partials/mobile-status.hbs");
  });

  it("abas no rodapé, uma tela por aba e menu que sobe do rodapé", () => {
    const scss = read("scss/components/mobile/_index.scss");
    expect(scss).toMatch(/\.sheet-tabs \{[^}]*bottom: 0;[^}]*position: fixed;/s);
    expect(scss).toContain(':has(nav.sheet-tabs .item.active:not([data-tab="main"]))');
    expect(scss).toContain(".mobile-row-menu-panel");
    expect(scss).toContain("overscroll-behavior-x: none");
    expect(scss).toContain("prefers-reduced-motion");
  });
});
