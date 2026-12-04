// @vitest-environment jsdom
/** Etapa 15: integração com o Swipe (API pública, classes do <body>, CSS) e o teste de tela. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DIALOG_OPEN_CLASS,
  SHEET_OPEN_CLASS,
  SWIPE_SHEET_OPEN_CLASS,
  isSwipeActive,
  swipeTabletWidth,
  syncOpenWindows,
  toggleSwipeChat
} from "../src/ui/swipe";
import { resolveMobileMode } from "../src/ui/mobile";

const ROOT = join(__dirname, "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
let swipeActive: boolean;

beforeEach(() => {
  swipeActive = true;
  (globalThis as any).game = { modules: { get: (id: string) => (id === "swipe-vtt" ? { active: swipeActive } : undefined) } };
  delete (globalThis as any).SwipeVTT;
  document.body.className = "";
  document.body.innerHTML = "";
  syncOpenWindows(); // zera o estado interno entre os testes
});

const openSheet = (extra = "") => {
  document.body.insertAdjacentHTML("beforeend", `<div class="application rmrpg sheet actor ${extra}"></div>`);
};

describe("API pública do Swipe", () => {
  it("só usa o Swipe quando o módulo está ativo", () => {
    (globalThis as any).SwipeVTT = { BREAKPOINTS: { LARGE_TABLET: 1100 } };
    expect(isSwipeActive()).toBe(true);
    expect(swipeTabletWidth(1024)).toBe(1100);
    swipeActive = false;
    expect(swipeTabletWidth(1024)).toBe(1024);
  });

  it("abre a gaveta de chat do Swipe (a premium tem prioridade) e avisa quando não há Swipe", () => {
    const basic = { toggle: vi.fn() };
    const premium = { toggle: vi.fn() };
    (globalThis as any).SwipeVTT = { MobileChatDrawer: basic };
    expect(toggleSwipeChat()).toBe(true);
    expect(basic.toggle).toHaveBeenCalledTimes(1);
    (globalThis as any).SwipeVTT = { MobileChatDrawer: basic, premium: { MobileChatDrawer: premium } };
    toggleSwipeChat();
    expect(premium.toggle).toHaveBeenCalledTimes(1);
    swipeActive = false;
    expect(toggleSwipeChat()).toBe(false);
  });

  it("o modo celular usa a largura de tablet do Swipe quando ele informa", () => {
    const env = { swipeMobile: true, coarsePointer: false, width: 1050, height: 800 };
    expect(resolveMobileMode("auto", env)).toBe(false);
    expect(resolveMobileMode("auto", { ...env, swipeMaxWidth: 1100 })).toBe(true);
  });
});

describe("classes do <body> com janelas do sistema abertas", () => {
  it("ficha aberta no celular: marca a ficha e pede ao Swipe para esconder os controles dele", () => {
    document.body.classList.add("rmrpg-mobile");
    openSheet();
    expect(syncOpenWindows()).toEqual({ sheet: true, dialog: false });
    expect(document.body.classList.contains(SHEET_OPEN_CLASS)).toBe(true);
    expect(document.body.classList.contains(SWIPE_SHEET_OPEN_CLASS)).toBe(true);
    document.body.innerHTML = "";
    syncOpenWindows();
    expect(document.body.classList.contains(SHEET_OPEN_CLASS)).toBe(false);
    expect(document.body.classList.contains(SWIPE_SHEET_OPEN_CLASS)).toBe(false);
  });

  it("não remove a classe do Swipe quando foi ele que a colocou (ficha própria dele)", () => {
    document.body.classList.add("rmrpg-mobile", SWIPE_SHEET_OPEN_CLASS);
    openSheet();
    syncOpenWindows();
    document.body.innerHTML = "";
    syncOpenWindows();
    expect(document.body.classList.contains(SWIPE_SHEET_OPEN_CLASS)).toBe(true);
  });

  it("ficha minimizada, fora do modo celular ou sem Swipe não esconde nada do Swipe", () => {
    document.body.classList.add("rmrpg-mobile");
    openSheet("minimized");
    expect(syncOpenWindows().sheet).toBe(false);
    document.body.innerHTML = "";
    document.body.classList.remove("rmrpg-mobile");
    openSheet();
    expect(syncOpenWindows().sheet).toBe(false);
    document.body.classList.add("rmrpg-mobile");
    swipeActive = false;
    expect(syncOpenWindows().sheet).toBe(true);
    expect(document.body.classList.contains(SWIPE_SHEET_OPEN_CLASS)).toBe(false);
  });

  it("marca diálogo do sistema aberto (o botão de chat do Swipe sai da frente)", () => {
    document.body.classList.add("rmrpg-mobile");
    document.body.insertAdjacentHTML("beforeend", `<div class="application dialog rmrpg rmrpg-dialog"></div>`);
    expect(syncOpenWindows().dialog).toBe(true);
    expect(document.body.classList.contains(DIALOG_OPEN_CLASS)).toBe(true);
  });

  it("é ligado no início do sistema e a cada troca do modo celular", () => {
    expect(read("src/system.ts")).toContain("initSwipeIntegration();");
    expect(read("src/ui/mobile.ts")).toMatch(/syncOpenWindows\(\);/);
  });
});

describe("CSS com o Swipe", () => {
  const scss = read("scss/components/mobile/_index.scss");

  it("botão e gaveta de chat do Swipe por cima da ficha, acima da barra de abas", () => {
    expect(scss).toMatch(/&\.swipe-vtt\.rmrpg-sheet-open \{\s*\.mobile-button-stack \{\s*bottom: calc\(4\.6rem/);
    expect(scss).toMatch(/\.mobile-chat-drawer \{\s*z-index: 10050;/);
    expect(scss).toMatch(/\.mobile-stack-btn:not\(\.chat-toggle-btn\) \{\s*opacity: 0;/);
    expect(scss).toMatch(/&\.swipe-vtt\.rmrpg-dialog-open:not\(\.mobile-chat-open\) \.mobile-button-stack/);
  });
});

describe("teste de tela (tools/mobile-layout)", () => {
  it("existe o script e ele cobre celular e tablet, fichas, diálogos e chat", () => {
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.scripts["test:layout"]).toContain("tools/mobile-layout/check.mjs");
    const check = read("tools/mobile-layout/check.mjs");
    expect(check).toMatch(/width: 360/);
    expect(check).toMatch(/width: 820/);
    expect(check).toContain("export const MIN_TARGET = 32");
    const harness = read("tools/mobile-layout/harness.mjs");
    for (const part of ["actor-", "item-", "dialog-", "chat-item-"]) expect(harness).toContain(part);
    // O CSS do Swipe não é copiado para o repositório (licença dele): só lido de uma instalação.
    expect(harness).toContain("process.env.SWIPE_STYLES");
  });

  it("não vai para o pacote instalado no Foundry", () => {
    const release = read("scripts/prepare-release.sh");
    expect(release).toContain("zip -r");
    expect(release).not.toContain("tools");
  });
});
