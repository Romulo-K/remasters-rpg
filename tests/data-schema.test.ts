import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { ACTOR_SCHEMAS, HTML_FIELDS, ITEM_SCHEMAS, type FieldFactory } from "../src/data/schema";

/** Fábrica falsa: cada campo vira o seu valor inicial, para comparar com o antigo template.json. */
const initialFactory: FieldFactory = {
  number: (initial) => initial,
  string: (initial) => initial,
  html: () => "",
  boolean: (initial) => initial,
  any: (initial) => initial,
  object: () => ({}),
  schema: (shape) => shape
};

const legacy = JSON.parse(readFileSync("tests/fixtures/legacy-template.json", "utf8"));

const resolveLegacy = (documentName: "Actor" | "Item", type: string) => {
  const section = legacy[documentName];
  const entry = { ...section[type] };
  const templates: string[] = entry.templates ?? [];
  delete entry.templates;
  return Object.assign({}, ...templates.map((name) => structuredClone(section.templates[name])), entry);
};

describe("modelos de dados = antigo template.json", () => {
  for (const [type, schemaFn] of Object.entries(ACTOR_SCHEMAS)) {
    it(`Ator ${type}`, () => {
      // PJ: idêntico. PN e Aliado ganharam campos na Etapa 8, mas mantêm todos os antigos.
      if (type === "player") expect(schemaFn(initialFactory)).toEqual(resolveLegacy("Actor", type));
      else expect(schemaFn(initialFactory)).toMatchObject(resolveLegacy("Actor", type));
    });
  }
  it("campos HTML do system.json = HTML_FIELDS", () => {
    const system = JSON.parse(readFileSync("system.json", "utf8"));
    for (const [type, fields] of Object.entries(HTML_FIELDS.Actor)) {
      expect(system.documentTypes.Actor[type]?.htmlFields ?? []).toEqual(fields);
    }
  });
  for (const [type, schemaFn] of Object.entries(ITEM_SCHEMAS)) {
    it(`Item ${type}`, () => {
      const model = (schemaFn as any)(initialFactory);
      if (type === "ability") {
        // Habilidade ganhou extraRestrictions (regra da casa, Etapa 11+), mantendo todos os campos antigos.
        expect(model).toMatchObject(resolveLegacy("Item", type));
        expect(model.ability.extraRestrictions).toEqual([]);
      } else {
        expect(model).toEqual(resolveLegacy("Item", type));
      }
    });
  }
  it("todos os tipos do system.json têm modelo", () => {
    const system = JSON.parse(readFileSync("system.json", "utf8"));
    expect(Object.keys(system.documentTypes.Actor).sort()).toEqual(Object.keys(ACTOR_SCHEMAS).sort());
    expect(Object.keys(system.documentTypes.Item).sort()).toEqual(Object.keys(ITEM_SCHEMAS).sort());
  });
});
