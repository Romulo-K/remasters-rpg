// @vitest-environment jsdom
/** Modo celular (Etapa 12): decisão, classe do <body>, integração com o Swipe e CSS. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  MOBILE_BODY_CLASS,
  SWIPE_BODY_CLASS,
  isMobileMode,
  readMobileEnvironment,
  refreshMobileMode,
  registerMobileSettings,
  resolveMobileMode
} from "../src/ui/mobile";

const ROOT = join(__dirname, "..");
const desktop = { swipeMobile: false, coarsePointer: false, width: 1920, height: 1080 };
const phone = { swipeMobile: false, coarsePointer: true, width: 390, height: 844 };
let settings: Record<string, unknown>;
let swipeActive: boolean;

const setViewport = (width: number, height: number, coarse: boolean) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
  (window as any).matchMedia = (q: string) => ({ matches: q.includes("coarse") ? coarse : false, addEventListener: vi.fn() });
};

beforeEach(() => {
  settings = { mobileMode: "auto" };
  swipeActive = false;
  (globalThis as any).game = {
    settings: { get: (_s: string, key: string) => settings[key], register: vi.fn() },
    modules: { get: (id: string) => (id === "swipe-vtt" ? { active: swipeActive } : undefined) }
  };
  delete (globalThis as any).SwipeVTT;
  document.body.className = "";
  setViewport(1920, 1080, false);
  refreshMobileMode({ rerender: false });
});

describe("decisão do modo celular", () => {
  it("a escolha 'Sempre' e 'Desligado' vale em qualquer tela", () => {
    expect(resolveMobileMode("always", desktop)).toBe(true);
    expect(resolveMobileMode("never", phone)).toBe(false);
  });

  it("no automático liga em celular e tablet pequeno de toque, não no computador", () => {
    expect(resolveMobileMode("auto", phone)).toBe(true);
    expect(resolveMobileMode("auto", { ...phone, width: 844, height: 390 })).toBe(true); // deitado
    expect(resolveMobileMode("auto", { ...phone, width: 820, height: 1180 })).toBe(true); // tablet em pé
    expect(resolveMobileMode("auto", { ...phone, width: 1366, height: 1024 })).toBe(false); // tablet grande deitado
    expect(resolveMobileMode("auto", desktop)).toBe(false);
    expect(resolveMobileMode("auto", { ...desktop, width: 600, height: 800 })).toBe(false); // janela pequena no mouse
  });

  it("segue o Swipe quando ele está em modo celular, até tablets", () => {
    expect(resolveMobileMode("auto", { ...desktop, swipeMobile: true, width: 1000, height: 700 })).toBe(true);
    expect(resolveMobileMode("auto", { ...desktop, swipeMobile: true })).toBe(false);
    expect(resolveMobileMode(undefined, phone)).toBe(true);
  });
});

describe("sinais do ambiente", () => {
  it("só considera o Swipe quando o módulo está ativo", () => {
    document.body.classList.add(SWIPE_BODY_CLASS);
    expect(readMobileEnvironment().swipeMobile).toBe(false);
    swipeActive = true;
    expect(readMobileEnvironment().swipeMobile).toBe(true);
  });

  it("usa o detector público do Swipe quando a classe ainda não chegou", () => {
    swipeActive = true;
    (globalThis as any).SwipeVTT = { MobileDetection: { isMobile: () => true } };
    expect(readMobileEnvironment().swipeMobile).toBe(true);
    (globalThis as any).SwipeVTT = { MobileDetection: { isMobile: () => { throw new Error("x"); } } };
    expect(readMobileEnvironment().swipeMobile).toBe(false);
  });
});

describe("classe do <body>", () => {
  it("liga e desliga a classe rmrpg-mobile conforme a tela e a configuração", () => {
    expect(isMobileMode()).toBe(false);
    setViewport(390, 844, true);
    expect(refreshMobileMode({ rerender: false })).toBe(true);
    expect(document.body.classList.contains(MOBILE_BODY_CLASS)).toBe(true);
    settings.mobileMode = "never";
    refreshMobileMode({ rerender: false });
    expect(document.body.classList.contains(MOBILE_BODY_CLASS)).toBe(false);
    expect(isMobileMode()).toBe(false);
  });

  it("redesenha só as fichas do sistema quando o modo muda (diálogos ficam como estão)", () => {
    const sheet = { rendered: true, options: { classes: ["rmrpg", "sheet", "actor"] }, render: vi.fn() };
    const dialog = { rendered: true, options: { classes: ["rmrpg", "rmrpg-dialog"] }, render: vi.fn() };
    const other = { rendered: true, options: { classes: ["sheet"] }, render: vi.fn() };
    (globalThis as any).foundry = { applications: { instances: new Map([["a", sheet], ["b", dialog], ["c", other]]) } };
    settings.mobileMode = "always";
    refreshMobileMode();
    expect(sheet.render).toHaveBeenCalledTimes(1);
    expect(dialog.render).not.toHaveBeenCalled();
    expect(other.render).not.toHaveBeenCalled();
    refreshMobileMode();
    expect(sheet.render).toHaveBeenCalledTimes(1); // sem mudança, sem redesenho
    delete (globalThis as any).foundry;
  });

  it("registra a configuração por pessoa com 'Automático' como padrão", () => {
    registerMobileSettings();
    const [, key, config] = (game.settings.register as any).mock.calls[0];
    expect(key).toBe("mobileMode");
    expect(config).toMatchObject({ scope: "client", config: true, default: "auto" });
    expect(Object.keys(config.choices)).toEqual(["auto", "always", "never"]);
  });
});

describe("CSS do modo celular", () => {
  const scss = readFileSync(join(ROOT, "scss/components/mobile/_index.scss"), "utf8");

  it("está incluído na folha do sistema e tudo fica sob body.rmrpg-mobile", () => {
    expect(readFileSync(join(ROOT, "scss/remasters-rpg.scss"), "utf8")).toContain('@use "components/mobile"');
    const topLevel = scss
      .split("\n")
      .filter((line) => /^[^\s/$@}][^;]*\{\s*$/.test(line));
    expect(topLevel).toEqual(["body.rmrpg-mobile {"]);
  });

  it("abre fichas em tela cheia, centraliza diálogos e garante áreas de toque", () => {
    expect(scss).toMatch(/\.application\.rmrpg\.sheet:not\(\.minimized\)/);
    expect(scss).toMatch(/position: fixed !important/);
    expect(scss).toMatch(/\.application\.rmrpg-dialog:not\(\.minimized\)/);
    expect(scss).toContain("$touch: 44px");
    expect(scss).toMatch(/font-size: max\(16px, 1em\)/);
    for (const hoverOnly of [".card-cog", ".tag-remove", ".qty-controls", ".feat-actions", ".skill-remove"]) {
      expect(scss).toContain(hoverOnly);
    }
  });

  it("vence as regras do Swipe que cortam a ficha (rolagem e altura)", () => {
    expect(scss).toMatch(/> \.window-content \{\s*overflow: hidden !important/);
    expect(scss).toMatch(/max-height: none !important/);
  });
});
