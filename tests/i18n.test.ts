import { describe, expect, it } from "vitest";
import { globSync, readFileSync } from "fs";

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const merge = (target: Record<string, any>, source: Record<string, any>) => {
  for (const [key, value] of Object.entries(source)) {
    if (isObject(value) && isObject(target[key])) merge(target[key], value);
    else target[key] = value;
  }
  return target;
};
const dictionary = globSync("lang-src/pt-BR/**/*.json")
  .sort((a, b) => a.localeCompare(b))
  .reduce((acc, file) => merge(acc, JSON.parse(readFileSync(file, "utf8"))), {} as Record<string, any>);
const has = (key: string) => key.split(".").reduce<any>((node, part) => (isObject(node) ? node[part] : undefined), dictionary) !== undefined;

describe("tradução em português", () => {
  it("toda chave RMRPG usada no código e nos templates existe", () => {
    const keys = new Set<string>();
    for (const file of [...globSync("src/**/*.ts"), ...globSync("templates/**/*.hbs")]) {
      for (const match of readFileSync(file, "utf8").matchAll(/["'`](RMRPG\.[A-Za-z0-9_.\-]+)["'`]/g)) {
        if (!match[1].endsWith(".")) keys.add(match[1]);
      }
    }
    expect([...keys].filter((key) => !has(key))).toEqual([]);
  });
  it("tipos de documento traduzidos", () => {
    const system = JSON.parse(readFileSync("system.json", "utf8"));
    for (const [documentName, types] of Object.entries<Record<string, unknown>>(system.documentTypes)) {
      for (const type of Object.keys(types)) expect(has(`TYPES.${documentName}.${type}`), `${documentName}.${type}`).toBe(true);
    }
  });
  it("só existe o idioma português (o sistema é sempre em português)", () => {
    const system = JSON.parse(readFileSync("system.json", "utf8"));
    expect(new Set(system.languages.map((entry: any) => entry.path))).toEqual(new Set(["lang/pt-BR.json"]));
  });
  it("templates não têm texto fixo em inglês", () => {
    const offenders: string[] = [];
    for (const file of globSync("templates/**/*.hbs")) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)) {
        const value = match[1];
        if (value.includes("{{")) continue;
        if (/[A-Za-z]{3,}/.test(value)) offenders.push(`${file}: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
