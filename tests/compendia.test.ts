import { describe, expect, it, vi } from "vitest";
import { createHash } from "crypto";
import { existsSync, readFileSync } from "fs";
import { ITEM_SCHEMAS, type FieldFactory } from "../src/data/schema";
import { SPECIAL_SUBTYPES, WEAPON_TRAITS } from "../src/rules/attacks";
import { GRADED_CONDITIONS } from "../src/rules/conditions";

const manifest = JSON.parse(readFileSync("compendia/manifest.json", "utf8"));
const system = JSON.parse(readFileSync("system.json", "utf8"));
const load = (name: string) => JSON.parse(readFileSync(`compendia/${name}.json`, "utf8"));
const byName = (name: string, docName: string) => {
  const doc = load(name).find((entry: any) => entry.name === docName);
  if (!doc) throw new Error(`${docName} não está em ${name}`);
  return doc;
};

const initialFactory: FieldFactory = {
  number: (initial) => initial,
  string: (initial) => initial,
  html: () => "",
  boolean: (initial) => initial,
  any: (initial) => initial,
  object: () => ({}),
  schema: (shape) => shape
};

/** Confere que o documento tem cada campo do modelo com um tipo compatível. */
const checkShape = (value: any, shape: any, path: string, errors: string[]) => {
  for (const [key, expected] of Object.entries(shape)) {
    const actual = value?.[key];
    const where = `${path}.${key}`;
    if (actual === undefined) {
      errors.push(`${where} ausente`);
      continue;
    }
    if (expected !== null && typeof expected === "object" && !Array.isArray(expected)) {
      if (Object.keys(expected as object).length) checkShape(actual, expected, where, errors);
      continue;
    }
    if (Array.isArray(expected)) continue; // listas livres
    if (typeof expected !== typeof actual && !(typeof expected === "string" && typeof actual !== "object")) {
      errors.push(`${where}: esperado ${typeof expected}, veio ${typeof actual}`);
    }
  }
};

describe("compêndios: estrutura", () => {
  it("todo compêndio do system.json tem conteúdo e o tipo certo", () => {
    for (const pack of system.packs) {
      expect(manifest.packs[pack.name], pack.name).toBeDefined();
      expect(manifest.packs[pack.name].type).toBe(pack.type);
      expect(existsSync(`compendia/${pack.name}.json`)).toBe(true);
      expect(pack.path).toBe(`packs/${pack.name}`);
    }
    expect(Object.keys(manifest.packs).sort()).toEqual(system.packs.map((p: any) => p.name).sort());
  });

  it("o manifesto confere com o conteúdo (hash) e a contagem", () => {
    for (const [name, info] of Object.entries<any>(manifest.packs)) {
      const text = readFileSync(`compendia/${name}.json`, "utf8");
      expect(createHash("sha1").update(text).digest("hex").slice(0, 12), name).toBe(info.hash);
      expect(JSON.parse(text).length, name).toBe(info.count);
    }
  });

  it("IDs únicos de 16 caracteres, marcados como conteúdo do sistema e com imagem existente", () => {
    const seen = new Set<string>();
    for (const name of Object.keys(manifest.packs)) {
      for (const doc of load(name)) {
        expect(doc._id).toMatch(/^[A-Za-z0-9]{16}$/);
        expect(seen.has(doc._id), doc.name).toBe(false);
        seen.add(doc._id);
        expect(doc.flags?.["remasters-rpg"]?.seeded).toBe(true);
        expect(existsSync(doc.img.replace("systems/remasters-rpg/", "")), doc.img).toBe(true);
      }
    }
  });

  it("itens seguem o modelo de dados do seu tipo", () => {
    const errors: string[] = [];
    for (const [name, info] of Object.entries<any>(manifest.packs)) {
      if (info.type !== "Item") continue;
      for (const doc of load(name)) {
        const schemaFn = (ITEM_SCHEMAS as any)[doc.type];
        expect(schemaFn, `${name}/${doc.name}: tipo ${doc.type}`).toBeDefined();
        checkShape(doc.system, schemaFn(initialFactory), `${name}/${doc.name}`, errors);
      }
    }
    expect(errors).toEqual([]);
  });

  it("descrições sem sobras do PDF", () => {
    for (const name of Object.keys(manifest.packs)) {
      const text = readFileSync(`compendia/${name}.json`, "utf8");
      expect(text, name).not.toMatch(/REMASTERS RPG · CAPÍTULO|ESPAÇO RESERVADO|Nota de revisão/);
    }
  });
});

describe("compêndios: conteúdo do livro", () => {
  it("quantidades por compêndio", () => {
    const counts = Object.fromEntries(Object.entries<any>(manifest.packs).map(([name, info]) => [name, info.count]));
    expect(counts).toEqual({
      armas: 41,
      explosivos: 7,
      equipamentos: 25,
      veiculos: 13,
      venenos: 8,
      vantagens: 93,
      "artes-marciais": 24,
      "efeitos-de-categoria": 75,
      regras: 5
    });
  });

  it("armas: traços e subtipos válidos; valores conferidos", () => {
    for (const doc of load("armas")) {
      for (const trait of doc.system.weapon.traits) {
        expect(WEAPON_TRAITS as readonly string[], `${doc.name}: ${trait.id}`).toContain(trait.id);
        if (trait.subtype) expect(SPECIAL_SUBTYPES as readonly string[]).toContain(trait.subtype);
      }
    }
    const sniper = byName("armas", "Sniper").system;
    expect(sniper.price).toBe(25);
    expect(sniper.weapon).toMatchObject({ category: "ranged", grip: "two", distance: { effective: 30, max: 60 }, ammo: { max: 3 } });
    expect(sniper.weapon.damage.base).toEqual({ dice: 3, die: "d8", type: "physical" });
    expect(sniper.weapon.traits).toContainEqual({ id: "perfurante", value: 2 });
    const espadaEnergia = byName("armas", "Espada de Energia").system.weapon;
    expect(espadaEnergia.damage.base.type).toBe("elemental");
    const shuriken = byName("armas", "Shuriken").system;
    expect(shuriken).toMatchObject({ quantity: 10, weight: 0.1 });
    expect(shuriken.weapon.traits.map((t: any) => t.id)).toEqual(["assassino", "arremessavel"]);
    expect(byName("armas", "Arma Improvisada (Pequeno)").system.weapon.improvised).toBe(true);
    expect(load("armas").some((doc: any) => doc.name === "Desarmado")).toBe(false);
  });

  it("vantagens: requisito e Rank separados da descrição", () => {
    const arqueiro2 = byName("vantagens", "Arqueiro II").system;
    expect(arqueiro2).toMatchObject({ requirements: "Arqueiro I", rank: "C" });
    expect(arqueiro2.description).not.toContain("Requisito");
    expect(byName("vantagens", "Arqueiro I").system.description).toContain("Disparo Preciso");
  });

  it("posturas e golpes especiais como ações com custo", () => {
    const docs = load("artes-marciais");
    expect(docs.filter((d: any) => d.name.startsWith("Postura")).length).toBe(6);
    expect(byName("artes-marciais", "Agarrão Rápido").system.action.cost).toBe("reaction");
    expect(byName("artes-marciais", "Acupuntura").system.action.cost).toBe("2");
    expect(byName("artes-marciais", "Postura Veloz").system.action.cost).toBe("free");
  });

  it("efeitos de categoria: categorias e condições válidas, custos do livro", async () => {
    const { ABILITY_RULES } = await import("../src/abilities/rules");
    const categories = new Set(ABILITY_RULES.categories.map((entry: any) => entry.id));
    for (const doc of load("efeitos-de-categoria")) {
      expect(categories.has(doc.system.category), `${doc.name}: ${doc.system.category}`).toBe(true);
      expect(doc.system.cost).toBeGreaterThan(0);
      if (doc.system.category === "condicao") expect(GRADED_CONDITIONS as readonly string[]).toContain(doc.system.condition);
    }
    expect(byName("efeitos-de-categoria", "Evocação (Evocar Aliado)").system.cost).toBe(21);
    expect(byName("efeitos-de-categoria", "Reforço (Característica Especial: Voo)").system.cost).toBe(12);
    expect(byName("efeitos-de-categoria", "Reforço (Amplificação de Atributo: Força)").system.cost).toBe(9);
    expect(byName("efeitos-de-categoria", "Manipulação Mental (Ordem)").system.cost).toBe(30);
  });

  it("diários de regras: condições com tabela de graus", () => {
    const conditions = byName("regras", "Condições");
    expect(conditions.pages.map((p: any) => p.name)).toContain("Dormindo");
    const dormindo = conditions.pages.find((p: any) => p.name === "Dormindo").text.content;
    expect(dormindo).toContain("<td>4º</td>");
    expect(dormindo).toContain("não pode ser acordada por meios externos");
    expect(byName("regras", "Condições Especiais").pages.length).toBe(12);
  });
});

describe("preenchimento dos compêndios", () => {
  it("troca só o conteúdo do sistema, mantém o do grupo e devolve a trava", async () => {
    vi.resetModules();
    (globalThis as any).game = { i18n: { localize: (k: string) => k, format: (k: string) => k } };
    const { seedPack } = await import("../src/compendia/seed");
    const calls: any = { deleted: [], created: [], configure: [] };
    const doc = (id: string, seeded: boolean) => ({ id, getFlag: () => (seeded ? true : undefined) });
    const pack = {
      locked: true,
      collection: "remasters-rpg.armas",
      configure: async (value: any) => calls.configure.push(value),
      getDocuments: async () => [doc("AAA", true), doc("BBB", false)],
      documentClass: {
        deleteDocuments: async (ids: string[]) => calls.deleted.push(...ids),
        createDocuments: async (data: any[], options: any) => calls.created.push({ ids: data.map((d) => d._id), keepId: options.keepId })
      }
    };
    const created = await seedPack(pack, [{ _id: "AAA" }, { _id: "CCC" }, { _id: "BBB" }]);
    expect(calls.deleted).toEqual(["AAA"]);
    expect(calls.created).toEqual([{ ids: ["AAA", "CCC"], keepId: true }]);
    expect(created).toBe(2);
    expect(calls.configure).toEqual([{ locked: false }, { locked: true }]);
  });
});
