// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import Handlebars from "handlebars";
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

/** Renderiza a ficha de ator com helpers simulados: pega erro de sintaxe, bloco aberto e partial faltando. */
const hb = Handlebars.create();
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith(".hbs") ? [path] : [];
  });
for (const file of walk("templates")) {
  hb.registerPartial(`systems/remasters-rpg/${file.replace(/\\/g, "/")}`, readFileSync(file, "utf8"));
}
hb.registerHelper("localize", (key: string) => String(key));
hb.registerHelper("selectOptions", () => new hb.SafeString("<option></option>"));
hb.registerHelper("checked", (value: unknown) => (value ? "checked" : ""));
hb.registerHelper("rmrpgEditor", (options: any) => new hb.SafeString(`<div class="editor" data-name="${options.hash.name}"></div>`));
hb.registerHelper("rmrpgTag", (name: unknown) => String(name ?? ""));

const body = hb.compile(readFileSync("templates/actors/actor-sheet-body.hbs", "utf8"), { strict: false });

const baseContext = (type: string) => ({
  actor: { name: "Teste", img: "", type },
  system: { rank: { value: "D" }, summon: { personality: "" }, npc: {}, player: {} },
  isPlayer: type === "player",
  isNPC: type === "npc",
  isSummon: type === "summon",
  isCharacter: true,
  showFeats: type !== "summon",
  showTrainingAllowance: type !== "npc",
  rankEditable: type !== "player",
  typeLabel: type,
  editable: true,
  attributeCards: [],
  skillEntries: [{ key: "observar", locked: type === "summon", trained: true, attributePath: "a", trainedPath: "b" }],
  trainingSummary: { used: 1, allowed: 3 },
  feats: [],
  resistanceEntries: [],
  equipmentCategories: [],
  attackItems: [],
  actionItems: [],
  reactionItems: [],
  abilityItems: [],
  protagonismSlots: [],
  advancementEntries: [],
  conditionChips: [],
  summon: {
    presenceWarnings: ["aviso"],
    originOptions: [{ value: "advantage", label: "Vantagem", selected: true }],
    kindOptions: [{ value: "animal", label: "Animal", selected: true }],
    sizeOptions: [{ value: "medio", label: "Médio", selected: true }],
    commanderOptions: [{ value: "", label: "—", selected: true }],
    senseOptions: [],
    moveOptions: [],
    principalOptions: [],
    isAnimal: true,
    hasPrincipalChoice: true,
    isAbility: true,
    base: { hp: 20, resistance: "Elemental", fixedSkills: "Sobrevivência", skillChoices: 1, skillChoiceOptions: "Atletismo / Acrobatismo", freeTraits: "" },
    strikes: [{ name: "Mordida", role: "Golpe principal", formula: "1d8 + Corpo", type: "Físico", traits: "Mortífero" }],
    pa: { spent: 2, budget: 6, remaining: 4 },
    attributes: { text: "15 de 15" },
    traits: [{ index: 0, name: "Veloz", cost: 1, group: "Mobilidade", summary: "x", issues: ["Requer"], hasIssues: true }]
  }
});

describe("ficha de ator renderiza para cada tipo", () => {
  for (const type of ["player", "npc", "summon"]) {
    it(type, () => {
      const html = body(baseContext(type));
      const root = document.createElement("div");
      root.innerHTML = html;
      const tabs = Array.from(root.querySelectorAll(".tab[data-group='primary']")).map((el) => (el as HTMLElement).dataset.tab);
      if (type === "summon") {
        expect(tabs).toEqual(["main", "summon", "actions", "inventory", "abilities", "effects"]);
        expect(root.querySelector("[data-action='summon-trait-add']")).not.toBeNull();
        expect(root.querySelector(".advantages-section")).toBeNull();
        expect(root.querySelector(".skill-trained-toggle[disabled]")).not.toBeNull();
        expect(root.querySelector("select[name='system.summon.commander']")).not.toBeNull();
      }
      if (type === "npc") {
        expect(tabs).toEqual(["main", "actions", "inventory", "abilities", "notes", "effects"]);
        expect(root.querySelector(".advantages-section")).not.toBeNull();
        expect(root.querySelector(".skills-allowance")).toBeNull();
        expect(root.querySelector("[data-name='system.npc.notes']")).not.toBeNull();
      }
      if (type === "player") {
        expect(tabs).toEqual(["main", "actions", "inventory", "abilities", "personal", "advancements", "effects"]);
        expect(root.querySelector(".protagonism-track")).not.toBeNull();
      }
      // A barra de abas tem um link para cada aba e nada sobra.
      const navTabs = Array.from(root.querySelectorAll("nav.tabs[data-group='primary'] [data-tab]")).map((el) => (el as HTMLElement).dataset.tab);
      expect(navTabs).toEqual(tabs);
      expect(root.querySelector(".reiki-card")).not.toBeNull();
    });
  }
});

describe("retrato", () => {
  // A ação nativa editImage do Foundry v13/v14 recusa qualquer elemento que não seja <img> (regressão da Etapa 11).
  it.each(["player", "npc", "summon"])("editImage fica na própria imagem (%s)", (type) => {
    const root = document.createElement("div");
    root.innerHTML = body({ ...baseContext(type), editable: true });
    const triggers = Array.from(root.querySelectorAll("[data-action='editImage']"));
    expect(triggers.length).toBeGreaterThan(0);
    for (const el of triggers) {
      expect(el.tagName).toBe("IMG");
      expect(el.getAttribute("data-edit")).toBe("img");
    }
  });

  it("vale também para a ficha de item", () => {
    const header = readFileSync("templates/items/partials/header.hbs", "utf8");
    expect(header).toMatch(/<img[^>]*data-edit="img"[^>]*data-action="editImage"|<img[^>]*data-action="editImage"[^>]*data-edit="img"/);
  });
});
