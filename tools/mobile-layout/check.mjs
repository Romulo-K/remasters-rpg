// Teste de tela do modo celular (Etapa 15): abre as fichas, diálogos e cartões de chat em larguras de
// celular e tablet num Chrome de verdade e falha se:
//   1. algo sai da tela para o lado (sem estar dentro de uma barra que rola de propósito);
//   2. um botão, campo ou link de ação visível fica menor que 32 px (difícil de acertar com o dedo).
// Uso: npm run test:layout   (faz o build antes)
// Opções por variável de ambiente:
//   CHROME_PATH=caminho do Chrome/Chromium (sem ela, usa o Chrome instalado)
//   THEMES=light,hero-dark          temas a testar (padrão: todos)
//   SWIPE_STYLES=pasta "styles" de um Swipe instalado, para testar também com o CSS dele
//   KEEP=1                          mantém as páginas geradas (o caminho aparece no fim)
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { renderAll, hasSwipeCss } from "./harness.mjs";

export const VIEWPORTS = [
  { name: "celular 360", width: 360, height: 780 },
  { name: "celular 390", width: 390, height: 844 },
  { name: "tablet 820", width: 820, height: 1180 }
];
const ALL_THEMES = ["light", "dark", "punk-city", "hero", "hero-dark", "villain"];
const themes = (process.env.THEMES ?? ALL_THEMES.join(",")).split(",").map((t) => t.trim()).filter(Boolean);
export const MIN_TARGET = 32;

/** Roda dentro da página: devolve os problemas encontrados. */
const inspect = (minTarget) => {
  const W = document.documentElement.clientWidth;
  const problems = [];
  const describe = (el) => {
    const cls = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).trim().split(/\s+/).slice(0, 2).join(".");
    const text = (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30);
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${text ? ` "${text}"` : ""}`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  // Está dentro de algo que rola na horizontal de propósito (barra de abas, tabela larga)?
  const inScroller = (el) => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (/(auto|scroll)/.test(s.overflowX)) return true;
      if (s.overflowX === "hidden" && e.getBoundingClientRect().right <= W + 1) return true;
    }
    return false;
  };
  const scope = document.querySelectorAll(".application *, #chat-log *");
  for (const el of scope) {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && visible(el) && !inScroller(el)) {
      const parent = el.parentElement?.getBoundingClientRect();
      // Só o primeiro elemento que sai (o pai ainda cabia), para não repetir a mesma falha em cascata.
      if (!parent || (parent.right <= W + 1 && parent.left >= -1)) problems.push(`sai da tela (${Math.round(r.left)}→${Math.round(r.right)} de ${W}px): ${describe(el)}`);
    }
  }
  const targets = document.querySelectorAll(
    ".application button, .application select, .application input:not([type=checkbox]):not([type=radio]):not([type=hidden]), .application a[data-action], .application [role=button], .application nav .item, #chat-log button"
  );
  for (const el of targets) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < minTarget - 0.5 || r.width < minTarget - 0.5) problems.push(`área de toque ${Math.round(r.width)}×${Math.round(r.height)}px: ${describe(el)}`);
  }
  return problems;
};

const launch = async () => {
  const args = ["--allow-file-access-from-files", "--disable-gpu"];
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH, args });
  try {
    return await chromium.launch({ channel: "chrome", args });
  } catch {
    return chromium.launch({ channel: "msedge", args });
  }
};

const main = async () => {
  const out = mkdtempSync(join(tmpdir(), "rmrpg-layout-"));
  const sets = [{ swipe: false }];
  if (hasSwipeCss) sets.push({ swipe: true });
  const browser = await launch();
  let failures = 0;
  let checked = 0;
  try {
    for (const set of sets) {
      const dir = join(out, set.swipe ? "swipe" : "sem-swipe");
      const pages = await renderAll(dir, { themes, swipe: set.swipe });
      for (const viewport of VIEWPORTS) {
        const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true });
        const tab = await context.newPage();
        const errors = [];
        tab.on("pageerror", (err) => errors.push(err.message));
        for (const { file, label } of pages) {
          errors.length = 0;
          await tab.goto(pathToFileURL(file).href);
          await tab.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 5000 }).catch(() => errors.push("a página não terminou de carregar"));
          const problems = [...errors.map((e) => `erro de script: ${e}`), ...(await tab.evaluate(inspect, MIN_TARGET))];
          checked++;
          if (problems.length) {
            failures++;
            console.log(`\n✗ ${viewport.name}${set.swipe ? " + Swipe" : ""} — ${label}`);
            for (const p of [...new Set(problems)].slice(0, 12)) console.log(`   • ${p}`);
          }
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    if (process.env.KEEP) console.log(`\nPáginas geradas em: ${out}`);
    else rmSync(out, { recursive: true, force: true });
  }
  console.log(`\n${checked} telas verificadas (${themes.length} tema(s), ${VIEWPORTS.length} tamanhos${hasSwipeCss ? ", com e sem o CSS do Swipe" : ""}): ${failures ? `${failures} com problema` : "tudo certo"}.`);
  process.exitCode = failures ? 1 : 0;
};

await main();
