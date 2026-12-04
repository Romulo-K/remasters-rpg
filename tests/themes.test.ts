// @vitest-environment jsdom
/** Temas (Etapa 11): escolha, migração, classes e guardas do SCSS. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  THEMES,
  THEME_SCHEME,
  applySheetTheme,
  initThemes,
  resolveTheme,
  setThemeClasses,
  themeClasses
} from "../src/ui/theme";

const ROOT = join(__dirname, "..");
let settings: Record<string, unknown>;

beforeEach(() => {
  settings = { defaultTheme: "auto", sheetTheme: "world", punkCityTheme: false };
  (globalThis as any).game = {
    user: { isGM: true },
    settings: {
      get: (scope: string, key: string) => (scope === "core" ? { colorScheme: { applications: "dark" } } : settings[key]),
      set: vi.fn(async (_scope: string, key: string, value: unknown) => {
        settings[key] = value;
      })
    }
  };
  (globalThis as any).Hooks = { on: vi.fn() };
  document.body.className = "";
});

describe("escolha do tema", () => {
  it("usa o tema do usuário, ou o da mesa quando ele escolhe 'Padrão da mesa'", () => {
    expect(resolveTheme("hero", "punk-city", "light")).toBe("hero");
    expect(resolveTheme("world", "punk-city", "light")).toBe("punk-city");
    expect(resolveTheme(undefined, "dark", "light")).toBe("dark");
  });

  it("'Automático' segue o esquema de cores do Foundry", () => {
    expect(resolveTheme("world", "auto", "dark")).toBe("dark");
    expect(resolveTheme("auto", "hero", "light")).toBe("light");
    expect(resolveTheme("valor-estranho", "outro", "dark")).toBe("dark");
  });

  it("cada tema tem esquema claro/escuro para os elementos nativos do Foundry", () => {
    for (const theme of THEMES) expect(["light", "dark"]).toContain(THEME_SCHEME[theme]);
    expect(themeClasses("punk-city")).toBe("rmrpg-theme rmrpg-theme-punk-city themed theme-dark");
    expect(themeClasses("hero")).toContain("theme-light");
    expect(themeClasses("hero-dark")).toContain("theme-dark");
  });
});

describe("aplicação", () => {
  it("troca as classes de tema sem perder as outras", () => {
    const el = document.createElement("div");
    el.className = "rmrpg-sheet flexcol rmrpg-theme rmrpg-theme-light themed theme-light";
    setThemeClasses(el, "dark");
    expect(el.className.split(" ")).toEqual(expect.arrayContaining(["rmrpg-sheet", "flexcol", "rmrpg-theme-dark", "theme-dark"]));
    expect(el.classList.contains("rmrpg-theme-light")).toBe(false);
    expect(el.classList.contains("theme-light")).toBe(false);
  });

  it("aplica na janela e no corpo da ficha, mesmo com opções somente-leitura (V2)", () => {
    settings.sheetTheme = "hero";
    document.body.innerHTML = `<form id="sheet"><div class="rmrpg-sheet rmrpg-theme-light theme-light"></div></form>`;
    const element = document.getElementById("sheet") as HTMLElement;
    const sheet = { options: Object.freeze({ classes: Object.freeze(["rmrpg"]) }), element };
    expect(() => applySheetTheme(sheet)).not.toThrow();
    expect(element.classList.contains("rmrpg-theme-hero")).toBe(true);
    expect(element.querySelector(".rmrpg-sheet")?.classList.contains("rmrpg-theme-hero")).toBe(true);
    expect(document.body.classList.contains("rmrpg-theme-hero")).toBe(true);
  });

  it("migra o antigo 'Tema Punk City' ligado para o tema padrão da mesa", async () => {
    settings.punkCityTheme = true;
    await initThemes();
    expect(settings.defaultTheme).toBe("punk-city");
    expect(settings.punkCityTheme).toBe(false);
    expect(document.body.classList.contains("rmrpg-theme-punk-city")).toBe(true);
  });
});

// ---------- Guardas do SCSS ----------
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : name.endsWith(".scss") ? [full] : [];
  });
const scss = walk(join(ROOT, "scss"));
const isTheme = (f: string) => relative(ROOT, f).replace(/\\/g, "/").startsWith("scss/themes/");
const tokensIn = (text: string) => new Set([...text.matchAll(/(--rm-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
const blockOf = (text: string, selector: string) => {
  const start = text.indexOf(selector);
  return start < 0 ? "" : text.slice(start, text.indexOf("\n}", start));
};

describe("SCSS dos temas", () => {
  const light = readFileSync(join(ROOT, "scss/themes/_light.scss"), "utf8");
  const defined = tokensIn(light);

  it("componentes não têm cores fixas: só tokens (var(--rm-*))", () => {
    const hits: string[] = [];
    for (const file of scss.filter((f) => !isTheme(f))) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (/^\s*\/\//.test(line)) return;
          const clean = line.replace(/rgba\(0, 0, 0, [\d.]+\)/g, "").replace(/url\([^)]*\)/g, "");
          if (/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(clean)) hits.push(`${relative(ROOT, file)}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(hits).toEqual([]);
  });

  it("todo token usado existe no tema Claro (base de todos os temas)", () => {
    const used = new Set<string>();
    for (const file of scss) for (const m of readFileSync(file, "utf8").matchAll(/var\((--rm-[a-z0-9-]+)/g)) used.add(m[1]);
    expect([...used].filter((t) => !defined.has(t))).toEqual([]);
  });

  it("Escuro, Punk City e as duas versões de Heróis redefinem as cores principais", () => {
    const core = ["--rm-bg", "--rm-surface", "--rm-text", "--rm-text-soft", "--rm-border", "--rm-accent", "--rm-on-accent", "--rm-header-bg", "--rm-on-header"];
    for (const theme of ["dark", "punk-city", "hero", "hero-dark", "villain"]) {
      const block = blockOf(readFileSync(join(ROOT, `scss/themes/_${theme}.scss`), "utf8"), `.rmrpg-theme-${theme} {`);
      const tokens = tokensIn(block);
      expect(core.filter((t) => !tokens.has(t)), theme).toEqual([]);
    }
  });

  it("as duas versões de Heróis definem as cores de quadrinho usadas no acabamento", () => {
    const comic = ["--rm-ink", "--rm-pop-yellow", "--rm-pop-red", "--rm-pop-blue", "--rm-name-outline", "--rm-pill-bg", "--rm-bg-size"];
    for (const theme of ["hero", "hero-dark"]) {
      const tokens = tokensIn(readFileSync(join(ROOT, `scss/themes/_${theme}.scss`), "utf8"));
      expect(comic.filter((t) => !tokens.has(t)), theme).toEqual([]);
    }
  });

  it("tokens que dependem de outros tokens são recalculados em cada tema", () => {
    const derived = blockOf(light, ":root,\n.rmrpg-theme-light,\n.rmrpg-theme-dark");
    for (const theme of THEMES) expect(derived).toContain(`.rmrpg-theme-${theme}`);
    const base = blockOf(light, ":root,\n.rmrpg-theme-light {");
    expect(base).not.toMatch(/--rm-[a-z-]+:\s*var\(--rm-/);
  });
});

describe("acabamento de quadrinho (Heróis e Vilões)", () => {
  // A estrutura da coluna (.rmrpg-sheet.rmrpg-actor-sheet .status-card h3) zera o espaçamento dos títulos;
  // a legenda do tema precisa de um seletor mais específico, senão as letras escapam da caixa.
  it("o título dos cartões da coluna tem seletor mais específico que a estrutura", () => {
    const css = readFileSync(join(ROOT, "dist/remasters-rpg.css"), "utf8");
    for (const theme of ["hero", "hero-dark", "villain"]) {
      expect(css).toContain(`.rmrpg-theme-${theme} .rmrpg-sheet.rmrpg-actor-sheet .status-card h3`);
    }
  });

  it("Heróis e Vilões: quadrinho americano sem mudar o alinhamento da ficha padrão", () => {
    for (const theme of ["hero", "hero-dark", "villain"]) {
      const tokens = readFileSync(join(ROOT, `scss/themes/_${theme}.scss`), "utf8");
      expect(tokens, theme).toContain("--rm-card-border-width: 1px;"); // mesma borda da ficha padrão
      expect(tokens, theme).toContain('--rm-font-display: "RMRPG Bebas Neue"'); // fonte da Punk City
      expect(tokens, theme).not.toContain("Bangers");
      expect(tokens, theme).toContain("--rm-header-image-size:"); // retícula do cabeçalho
    }
    const comic = readFileSync(join(ROOT, "scss/themes/_comic.scss"), "utf8");
    const hero = readFileSync(join(ROOT, "scss/themes/_hero-extras.scss"), "utf8");
    const villain = readFileSync(join(ROOT, "scss/themes/_villain-extras.scss"), "utf8");
    // Nada de inclinar, girar ou mudar medidas: só cor, tinta e sombra.
    for (const [name, css] of [["comic", comic], ["hero", hero], ["villain", villain]]) {
      expect(css, name).not.toMatch(/skew|rotate\(|clip-path|padding|margin|font-size|width:|height:/);
    }
    expect(hero).toContain("comic-finish(");
    expect(villain).toContain("$dir: -1"); // sombra do vilão para a esquerda
    expect(hero).not.toContain("rmrpg-theme-villain");
    expect(villain).not.toContain("rmrpg-theme-hero");
  });

  it("as fontes de impacto têm métricas fixas (iguais no Windows e no Linux)", () => {
    const fonts = readFileSync(join(ROOT, "scss/themes/_fonts.scss"), "utf8");
    expect(fonts.match(/ascent-override/g)?.length).toBe(2);
    expect(fonts.match(/descent-override/g)?.length).toBe(2);
  });
});
