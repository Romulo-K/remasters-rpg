/** Cartão de item no chat (Etapa 11): estatísticas e traços a partir dos dados da arma. */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("../src/foundry/compat.js", () => ({ ChatMessage: {}, enrichHTML: async (v: string) => v }));
vi.mock("../src/ui/chat/render.js", () => ({ getChatMeta: () => ({}), renderChatCard: async () => "" }));

const { buildItemChatData } = await import("../src/sheets/player/inventory/chat");

const lang = JSON.parse(readFileSync(join(__dirname, "../lang/pt-BR.json"), "utf8"));
const localize = (key: string) => key.split(".").reduce((o: any, k) => o?.[k], lang) ?? key;
const armas = JSON.parse(readFileSync(join(__dirname, "../compendia/armas.json"), "utf8"));
const byName = (name: string) => ({ type: "weapon", ...armas.find((a: any) => a.name === name) });

describe("cartão de item no chat", () => {
  it("arma corpo a corpo: dano com atributo e tipo, empunhadura, peso, preço e traços", () => {
    const data = buildItemChatData(byName("Katana"), localize);
    expect(data.typeLabel).toBe("Arma");
    expect(data.categoryLabel).toBe("Corpo a corpo");
    const stats = Object.fromEntries(data.stats.map((s) => [s.label, s.value]));
    expect(stats["Dano"]).toBe("1d6 + Corpo · Físico");
    expect(stats["Empunhadura"]).toBe("Uma mão");
    expect(stats["Preço"]).toBe("$20");
    expect(stats["Alcance"]).toBeUndefined();
    expect(data.traits).toEqual(["Assassino", "Mortífero", "Versátil"]);
  });

  it("arma a distância mostra alcance e munição", () => {
    const stats = Object.fromEntries(buildItemChatData(byName("Pistola"), localize).stats.map((s) => [s.label, s.value]));
    expect(stats["Alcance"]).toBe("15 / 30");
    expect(stats["Munição"]).toBe("10 / 10");
    // Pelo livro, armas a distância não somam atributo ao dano.
    expect(stats["Dano"]).toBe("2d6 · Físico");
  });

  it("item comum: sem dados de arma, com etiquetas", () => {
    const data = buildItemChatData({ type: "consumable", name: "Antídoto", system: { weight: 0, price: 5, tags: ["cura"] } }, localize);
    expect(data.traits).toEqual([]);
    expect(data.stats.map((s) => s.label)).toEqual(["Peso", "Preço"]);
    expect(data.typeLabel).toBe("Consumível");
  });

  it("todos os textos do cartão existem em pt-BR", () => {
    for (const key of ["Damage", "Grip", "Range", "Piercing", "Weight", "Price", "Traits"]) {
      expect(typeof lang.RMRPG.ItemChat[key]).toBe("string");
    }
  });
});
