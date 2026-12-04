// Gera páginas HTML das fichas, diálogos e cartões de chat do sistema fora do Foundry, com os templates e o
// código compilado de verdade (dist/) e globais simulados. Usado pelo teste de tela do celular (check.mjs).
// Requer `npm run build` antes. Não faz parte do pacote instalado no Foundry.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

export const REPO = fileURLToPath(new URL("../..", import.meta.url));
const HERE = fileURLToPath(new URL(".", import.meta.url));
const require = createRequire(join(REPO, "package.json"));
const Handlebars = require("handlebars");
const fileUrl = (p) => pathToFileURL(p).href;

// ---------- Globais simulados do Foundry ----------
const lang = JSON.parse(readFileSync(join(REPO, "lang/pt-BR.json"), "utf8"));
const lookup = (key) => String(key).split(".").reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), lang);
const localize = (key) => {
  const v = lookup(key);
  return typeof v === "string" ? v : String(key);
};
const format = (key, data = {}) => localize(key).replace(/\{(\w+)\}/g, (_, k) => String(data[k] ?? `{${k}}`));
const getProperty = (obj, path) => String(path).split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
const setProperty = (obj, path, value) => {
  const parts = String(path).split(".");
  let o = obj;
  for (const p of parts.slice(0, -1)) o = o[p] ??= {};
  o[parts.at(-1)] = value;
  return true;
};
const deepClone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const mergeObject = (a, b) => {
  const out = deepClone(a) ?? {};
  for (const [k, v] of Object.entries(b ?? {})) out[k] = v && typeof v === "object" && !Array.isArray(v) ? mergeObject(out[k] ?? {}, v) : v;
  return out;
};
const settings = { multipleRestrictions: true, sheetTheme: "light", encumbrance: true, gmSecretTargetInfo: false, conditionAutomation: true };
let capturedDialog = null;
const DialogV2 = { wait: async (opts) => ((capturedDialog = opts), null), confirm: async () => false, prompt: async () => null };
class Stub {
  static defineSchema() {
    return {};
  }
}
globalThis.game = {
  i18n: { localize, format, has: (k) => typeof lookup(k) === "string", lang: "pt-BR" },
  settings: { get: (_s, k) => settings[k], set: () => {}, register: () => {} },
  user: { id: "u1", isGM: true },
  users: { contents: [] },
  actors: { get: () => null, contents: [] },
  messages: { contents: [] },
  modules: { get: () => undefined },
  time: { worldTime: 0 },
  combat: null,
  socket: { emit: () => {} },
  system: { id: "remasters-rpg" }
};
globalThis.foundry = {
  documents: Object.fromEntries(["Actor", "Item", "Combat", "Combatant", "ChatMessage", "ActiveEffect", "TokenDocument", "User"].map((n) => [n, class extends Stub {}])),
  abstract: { TypeDataModel: class extends Stub {} },
  data: { fields: new Proxy({}, { get: () => class { constructor(...a) { this.args = a; } } }) },
  utils: { getProperty, setProperty, deepClone, mergeObject, duplicate: deepClone, expandObject: (o) => o, flattenObject: (o) => o },
  applications: {
    instances: new Map(),
    api: { DialogV2 },
    handlebars: { renderTemplate: async (path, data) => Handlebars.compile(readFileSync(join(REPO, path.replace("systems/remasters-rpg/", "")), "utf8"))(data) }
  }
};
globalThis.CONFIG = { statusEffects: [], RMRPG: {} };
globalThis.ui = { notifications: { warn() {}, error() {}, info() {} }, windows: {} };
globalThis.Handlebars = Handlebars;

const dist = (p) => import(fileUrl(join(REPO, "dist", p)));
for (const [name, fn] of Object.entries(await dist("ui/editor-helper.js"))) if (/^register/.test(name)) fn();
for (const [name, fn] of Object.entries(await dist("ui/tag-labels.js"))) if (/^register/.test(name)) fn();
Handlebars.registerHelper("localize", (key, options) => (options?.hash && Object.keys(options.hash).length ? format(key, options.hash) : localize(key)));
Handlebars.registerHelper("checked", (v) => (v ? "checked" : ""));
Handlebars.registerHelper("eq", (a, b) => a === b);
Handlebars.registerHelper("selectOptions", (choices, options) => {
  const { selected, valueAttr = "value", labelAttr = "label", localize: loc, blank } = options.hash ?? {};
  const entries = Array.isArray(choices)
    ? choices.map((c) => (typeof c === "object" ? [c[valueAttr], c[labelAttr]] : [c, c]))
    : Object.entries(choices ?? {}).map(([k, v]) => [k, typeof v === "object" ? (v[labelAttr] ?? v.label) : v]);
  let html = blank !== undefined ? `<option value="">${blank}</option>` : "";
  for (const [value, label] of entries) html += `<option value="${value}" ${String(value) === String(selected) ? "selected" : ""}>${loc ? localize(label) : label}</option>`;
  return new Handlebars.SafeString(html);
});
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : n.endsWith(".hbs") ? [join(dir, n)] : []));
for (const file of walk(join(REPO, "templates"))) {
  Handlebars.registerPartial(`systems/remasters-rpg/${file.slice(REPO.length).replace(/^[\\/]/, "").replaceAll("\\", "/")}`, readFileSync(file, "utf8"));
}

// ---------- Dados de exemplo (compêndios do sistema) ----------
const compendium = (name) => JSON.parse(readFileSync(join(REPO, "compendia", `${name}.json`), "utf8"));
const collection = (docs) => {
  const items = docs.map((d, i) => ({ ...d, id: d._id ?? `item${i}`, _id: d._id ?? `item${i}`, uuid: `Actor.a1.Item.${d._id ?? i}`, system: d.system ?? {}, getFlag: () => undefined, flags: d.flags ?? {} }));
  const col = [...items];
  col.contents = items;
  col.get = (id) => items.find((i) => i.id === id);
  col.size = items.length;
  return col;
};
const armas = compendium("armas");
const vantagens = compendium("vantagens");
const equipamentos = compendium("equipamentos");
const artes = compendium("artes-marciais");
const efeitos = compendium("efeitos-de-categoria");
const pick = (list, names) => names.map((n) => list.find((d) => d.name === n)).filter(Boolean);
const ability = {
  _id: "abil1",
  name: "Rajada Explosiva",
  type: "ability",
  img: "systems/remasters-rpg/assets/icons/spiky-explosion.png",
  system: {
    description: "<p>Libera uma explosão concentrada a partir das palmas.</p>",
    ability: {
      categories: [],
      characteristics: [{ id: "destruicao", level: 3 }, { id: "distancia", level: 2 }],
      enhancements: [],
      castingTime: "auto",
      restrictions: { id: "simbolismo", description: "<p>Gesto com as mãos.</p>", advances: 0, advancesTarget: 0 },
      extraRestrictions: [{ id: "lenta", description: "Precisa se concentrar.", advances: 0, advancesTarget: 1 }]
    }
  }
};
const baseSystem = {
  rank: { value: "C", bonus: 3 },
  attributes: { corpo: { value: 4 }, coordenacao: { value: 5 }, agilidade: { value: 3 }, atencao: { value: 4 }, mente: { value: 6 }, carisma: { value: 2 } },
  derived: { reflexo: 6, vigor: 7, determinacao: 9, iniciativa: 4 },
  defense: { calculated: 18, value: 0, parry: 0 },
  movement: { rate: 5, effective: 5 },
  resistance: { fisico: 2, elemental: 0, mental: 1 },
  hp: { value: 34, max: 45, temp: 5 },
  player: {
    skills: { custom: [{ id: "c1", label: "Pilotagem de Mechas Gigantes", attribute: "agilidade", trained: true, bonus: 0 }] },
    reiki: { current: 3, max: 5, bonus: 0 },
    protagonism: { value: 2 },
    credits: 120,
    pc: { total: 66, adjust: 0 },
    progression: { advancementCount: 3, advancements: [] },
    personal: { aspect: "coragem" }
  }
};
export const ACTORS = {
  player: { name: "Rin Takeda Nakamura", type: "player", system: baseSystem, items: [...pick(armas, ["Katana", "Pistola", "Arco"]), ...vantagens.slice(0, 3), ...equipamentos.slice(0, 4), ability, ...artes.slice(0, 2)] },
  npc: { name: "Capitão Ishida", type: "npc", system: { ...baseSystem, npc: { description: "", notes: "" } }, items: [...pick(armas, ["Espada Longa"]), ...vantagens.slice(3, 5)] },
  summon: { name: "Lobo de Caça", type: "summon", system: { ...baseSystem, summon: { origin: "advantage", kind: "animal", size: "medio", traits: [], computed: {}, personality: "" } }, items: [] }
};
export const ITEMS = { weapon: pick(armas, ["Katana"])[0], feat: vantagens[0], ability, effect: efeitos[0], item: equipamentos[0] };

// ---------- Página ----------
const css = readFileSync(join(REPO, "dist/remasters-rpg.css"), "utf8").replaceAll("../assets/", fileUrl(join(REPO, "assets")) + "/");
const base = readFileSync(join(HERE, "foundry-base.css"), "utf8");
/** CSS do Swipe (opcional): pasta "styles" de um Swipe instalado, em SWIPE_STYLES. Não é distribuído aqui. */
const swipeDir = process.env.SWIPE_STYLES;
const swipeCss = swipeDir && existsSync(swipeDir) ? readdirSync(swipeDir).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(swipeDir, f), "utf8")).join("\n") : "";
export const hasSwipeCss = Boolean(swipeCss);

const page = ({ theme, swipe, body, script = "" }) => `<!doctype html><html lang="pt-BR" style="overscroll-behavior-x:none"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><base href="${fileUrl(REPO)}/">
<style>${base}</style><style>${swipe ? swipeCss : ""}</style><style>${css}</style></head>
<body class="vtt game system-remasters-rpg theme-dark rmrpg-theme-${theme} rmrpg-mobile${swipe ? " swipe-vtt" : ""}">${body}
<script type="module">
const lang = await (await fetch(${JSON.stringify(fileUrl(join(REPO, "lang/pt-BR.json")))})).json();
globalThis.game = { i18n: { localize: (k) => k.split(".").reduce((o, p) => o?.[p], lang) ?? k } };
${script}
document.body.dataset.ready = "1";
</script></body></html>`;

const windowHtml = (kind, theme, title, content) =>
  `<div class="application sheet ${kind} rmrpg rmrpg-v2 themed theme-dark rmrpg-theme-window rmrpg-theme-${theme}" style="left:30px;top:30px;width:700px;height:600px">
<header class="window-header"><h1 class="window-title">${title}</h1><button type="button" class="header-control" aria-label="Fechar">×</button></header>
<form class="window-content">${content}</form></div>`;

/** Ativa a aba pedida do grupo principal e liga os gestos do celular, como a ficha faz ao abrir. */
const actorScript = (tab) => `
const root = document.querySelector(".application");
const show = (t) => root.querySelectorAll('[data-group="primary"][data-tab], nav[data-group="primary"] .item[data-tab]').forEach((e) => e.classList.toggle("active", e.dataset.tab === t));
show(${JSON.stringify(tab)});
root.querySelector("nav.sheet-tabs")?.addEventListener("click", (e) => { const it = e.target.closest("[data-tab]"); if (it) show(it.dataset.tab); });
const { bindMobileActorSheet } = await import(${JSON.stringify(fileUrl(join(REPO, "dist/ui/mobile-sheet.js")))});
bindMobileActorSheet(root);`;

const itemScript = (tab) => `
document.querySelectorAll("nav.tabs[data-group]").forEach((nav) => {
  const items = nav.querySelectorAll(".item[data-tab]");
  const want = nav.querySelector('.item[data-tab="${tab}"]') ? "${tab}" : items[0]?.dataset.tab;
  items.forEach((i) => i.classList.toggle("active", i.dataset.tab === want));
  document.querySelectorAll('.tab[data-group="' + nav.dataset.group + '"]').forEach((t) => t.classList.toggle("active", t.dataset.tab === want));
});`;

/** Gera todas as páginas em `out` e devolve [{ file, label }]. */
export const renderAll = async (out, { themes = ["light"], swipe = false } = {}) => {
  mkdirSync(out, { recursive: true });
  const pages = [];
  const write = (name, html, label) => {
    writeFileSync(join(out, name), html);
    pages.push({ file: join(out, name), label });
  };
  const { buildActorContext } = await dist("sheets/actor/context.js");
  const { buildItemContext } = await dist("sheets/item/context.js");
  const actorTpl = Handlebars.compile(readFileSync(join(REPO, "templates/actors/actor-sheet-body.hbs"), "utf8"));
  const itemTpl = Handlebars.compile(readFileSync(join(REPO, "templates/items/item-sheet-body.hbs"), "utf8"));

  for (const theme of themes) {
    settings.sheetTheme = theme;
    for (const [type, raw] of Object.entries(ACTORS)) {
      const actor = { ...raw, id: "a1", img: "icons/svg/mystery-man.svg", items: collection(raw.items), effects: collection([]), statuses: new Set(), isOwner: true, getFlag: () => undefined, flags: {}, _source: { system: deepClone(raw.system) } };
      const context = { actor, document: actor, owner: true, editable: true, isV2Sheet: true, enriched: {} };
      await buildActorContext({ actor, document: actor, isEditable: true, equipmentOpenState: {}, options: {} }, context);
      context.isMobile = true;
      const body = actorTpl(context);
      const tabs = [...body.matchAll(/<a class="item[^"]*" data-tab="([^"]+)"/g)].map((m) => m[1]);
      for (const tab of new Set(tabs)) {
        write(`actor-${type}-${tab}-${theme}.html`, page({ theme, swipe, body: windowHtml("actor", theme, actor.name, body), script: actorScript(tab) }), `${type} › ${tab} (${theme})`);
      }
    }
    for (const [key, doc] of Object.entries(ITEMS)) {
      const item = { ...doc, id: doc._id ?? key, uuid: `Item.${key}`, system: deepClone(doc.system ?? {}), parent: null, actor: null, getFlag: () => undefined, flags: {}, isOwner: true, _source: deepClone(doc) };
      const context = { item, document: item, system: item.system, owner: true, editable: true, isV2Sheet: true, enriched: {} };
      await buildItemContext({ item, document: item, isEditable: true, options: {} }, context);
      context.isMobile = true;
      const body = itemTpl(context);
      const tabs = [...body.matchAll(/<a class="item[^"]*" data-tab="([^"]+)"/g)].map((m) => m[1]);
      for (const tab of tabs.length ? new Set(tabs) : ["-"]) {
        write(`item-${key}-${tab}-${theme}.html`, page({ theme, swipe, body: windowHtml("item", theme, item.name, body), script: itemScript(tab) }), `item ${key} › ${tab} (${theme})`);
      }
    }
    // Diálogos de teste e dano, com o conteúdo gerado pelo código real.
    const { openRollDialog } = await dist("sheets/player/rolls/dialog.js");
    const { openDamageRollDialog } = await dist("sheets/player/rolls/damage-dialog.js");
    const dialogs = [];
    await openRollDialog("Teste de Atletismo", [{ name: "Corpo", label: "Corpo", value: 4, kind: "attribute" }, { name: "Bônus de Rank", label: "Bônus de Rank", value: 3, kind: "rank" }]);
    dialogs.push(["roll", "Teste de Atletismo", capturedDialog]);
    await openDamageRollDialog("Dano: Katana", {
      entries: [{ label: "Katana", formula: "1d6", damageType: "physical", checked: true }, { label: "Assassino", formula: "1d4", damageType: "physical", checked: false }],
      modifiers: [{ label: "Corpo", value: 4, kind: "attribute", enabled: true, damageType: "physical" }],
      criticalMultiplier: 1,
      piercing: 0,
      automatic: null
    });
    dialogs.push(["damage", "Dano: Katana", capturedDialog]);
    for (const [key, title, opts] of dialogs) {
      const buttons = (opts?.buttons ?? []).map((b) => `<button type="button" data-action="${b.action ?? ""}">${b.label ?? ""}</button>`).join("");
      const html = `<div class="application dialog rmrpg ${(opts?.classes ?? []).join(" ")} themed theme-dark" style="left:200px;top:100px;width:520px">
<header class="window-header"><h1 class="window-title">${title}</h1><button type="button" class="header-control" aria-label="Fechar">×</button></header>
<div class="window-content">${String(opts?.content ?? "").replaceAll('<details class="rmrpg-fold" open>', '<details class="rmrpg-fold">')}<footer class="form-footer" style="display:flex">${buttons}</footer></div></div>`;
      write(`dialog-${key}-${theme}.html`, page({ theme, swipe, body: html }), `diálogo ${key} (${theme})`);
    }
    // Cartão de item no chat (largura da gaveta de chat do Swipe).
    const { buildItemChatData } = await dist("sheets/player/inventory/chat.js");
    const { renderChatCard } = await dist("ui/chat/render.js");
    const katana = { type: "weapon", ...ITEMS.weapon };
    const card = await renderChatCard("inventory-item", { actorImg: "icons/svg/mystery-man.svg", actorName: "Rin Takeda", createdBy: "Mestre", ...buildItemChatData(katana, localize), description: katana.system.description, hasDescription: true });
    write(`chat-item-${theme}.html`, page({ theme, swipe, body: `<ol id="chat-log" style="list-style:none;margin:0 auto;padding:8px;max-width:460px"><li class="chat-message message"><div class="message-content">${card}</div></li></ol>` }), `chat › item (${theme})`);
  }
  return pages;
};
