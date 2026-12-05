/**
 * Integridade do pacote (Etapa 10): tudo que o system.json, o código e os
 * compêndios apontam precisa existir no zip do release.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..");
const manifest = JSON.parse(readFileSync(join(ROOT, "system.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

/** Pastas que vão no zip (ver scripts/prepare-release.sh). */
const RELEASE_DIRS = ["assets", "compendia", "dist", "lang", "templates"];

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

describe("system.json", () => {
  it("aponta só para arquivos que vão no release", () => {
    const paths = [...manifest.esmodules, ...manifest.styles, ...manifest.languages.map((l: any) => l.path)];
    for (const p of paths) {
      expect(RELEASE_DIRS.some((d) => p.startsWith(`${d}/`)), p).toBe(true);
      expect(existsSync(join(ROOT, p)), `${p} existe (rode npm run build)`).toBe(true);
    }
  });

  it("versão, download e package.json concordam", () => {
    expect(manifest.version).toBe(pkg.version);
    // Manifesto e pacote servidos direto do repositório (ver scripts/prepare-release.sh).
    expect(manifest.manifest).toBe("https://raw.githubusercontent.com/Romulo-K/remasters-rpg/main/system.json");
    expect(manifest.download).toBe(`https://raw.githubusercontent.com/Romulo-K/remasters-rpg/main/packages/remasters-rpg-${manifest.version}.zip`);
    expect(manifest.compatibility.minimum).toBe("13");
    expect(manifest.compatibility.verified).toBe("14");
  });

  it("compêndios têm nome único e conteúdo gerado", () => {
    const names = manifest.packs.map((p: any) => p.name);
    expect(new Set(names).size).toBe(names.length);
    const compendia = JSON.parse(readFileSync(join(ROOT, "compendia/manifest.json"), "utf8"));
    const generated = new Set(Object.keys(compendia.packs ?? compendia));
    for (const name of names) expect(generated.has(name), `compendia para ${name}`).toBe(true);
  });

  it("o CHANGELOG tem a versão atual", () => {
    expect(readFileSync(join(ROOT, "CHANGELOG.md"), "utf8")).toContain(`## [${manifest.version}]`);
  });
});

describe("referências internas", () => {
  const sources = [...walk(join(ROOT, "src")), ...walk(join(ROOT, "templates")), ...walk(join(ROOT, "scss")), ...walk(join(ROOT, "compendia"))];
  const refs = new Set<string>();
  for (const file of sources) {
    for (const m of readFileSync(file, "utf8").matchAll(/systems\/remasters-rpg\/([A-Za-z0-9_./-]+\.[a-z0-9]{2,5})\b/g)) refs.add(m[1]);
  }

  it("todo template, ícone e imagem referenciado existe", () => {
    expect(refs.size).toBeGreaterThan(50);
    const missing = [...refs].filter((r) => !existsSync(join(ROOT, r)));
    expect(missing).toEqual([]);
  });

  it("nada referenciado fica fora do zip", () => {
    const outside = [...refs].filter((r) => !RELEASE_DIRS.some((d) => r.startsWith(`${d}/`)));
    expect(outside).toEqual([]);
  });
});
