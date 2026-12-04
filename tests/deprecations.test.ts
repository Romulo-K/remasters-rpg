/**
 * Varredura de APIs obsoletas (Etapa 10): impede que código do v10–v12 volte
 * a entrar no sistema e quebre no v14/v15. As regras de ESLint cobrem os globais;
 * aqui ficam os padrões textuais em código e templates.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..");

const walk = (dir: string, ext: string[]): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walk(full, ext);
    return ext.some((e) => name.endsWith(e)) ? [full] : [];
  });

/** Único arquivo que pode falar com o legado (com alternativa moderna ao lado). */
const COMPAT = new Set(["src/foundry/compat.ts", "src/ui/chat/hooks.ts", "src/sheets/shared/save-form.ts"]);

type Rule = { pattern: RegExp; why: string };

const SRC_RULES: Rule[] = [
  { pattern: /\{\s*async:\s*(true|false)/, why: "a opção async de enrichHTML/evaluate saiu no v13 (tudo é assíncrono)" },
  { pattern: /\.render\(\s*true\s*[,)]/, why: "render(true) está obsoleto: use render({ force: true }) ou render()" },
  { pattern: /CHAT_MESSAGE_TYPES/, why: "CONST.CHAT_MESSAGE_TYPES saiu: use CHAT_MESSAGE_STYLES" },
  { pattern: /\.data\.data\b/, why: "acesso de dados do v9" },
  { pattern: /\btoggleEffect\(/, why: "Token#toggleEffect saiu: use actor.toggleStatusEffect" },
  { pattern: /Hooks\.on\(\s*["']render(Actor|Item)Sheet["']/, why: "hooks de ficha V1; as fichas V2 usam renderActorSheetV2/renderItemSheetV2" },
  { pattern: /Hooks\.on\(\s*["']renderChatMessage["']/, why: "renderChatMessage (jQuery) sai no v15" },
  { pattern: /\bnew Dialog\(/, why: "Dialog V1: use os diálogos de src/ui/dialogs (DialogV2)" },
  { pattern: /\bgetData\s*\(/, why: "getData é do V1: fichas V2 usam _prepareContext" },
  { pattern: /\bentity\b/i, why: "termo 'entity' do v8" },
  { pattern: /\bjQuery\b|\$\(\s*["'`<]/, why: "jQuery não existe mais no v14" }
];

const TEMPLATE_RULES: Rule[] = [
  { pattern: /\{\{\s*editor\b/, why: "{{editor}} sai no v14: use {{rmrpgEditor}} (prose-mirror)" },
  { pattern: /\{\{#select\b/, why: "{{#select}} saiu: use {{selectOptions}}" },
  { pattern: /\{\{\s*filePicker\b/, why: "{{filePicker}} é do V1" },
  { pattern: /data-dtype=/, why: "data-dtype é do FormDataExtended V1: tipos vêm do modelo de dados" }
];

const scan = (files: string[], rules: Rule[], skip: Set<string> = new Set()) => {
  const hits: string[] = [];
  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, "/");
    if (skip.has(rel)) continue;
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\/?\*)/.test(line)) return; // comentários
      for (const rule of rules) if (rule.pattern.test(line)) hits.push(`${rel}:${i + 1} — ${rule.why}`);
    });
  }
  return hits;
};

describe("varredura de APIs obsoletas", () => {
  it("código-fonte não usa APIs removidas no v13/v14", () => {
    // getData aparece só nas fichas clássicas (V1), que ficam como alternativa enquanto o v13 for suportado.
    const files = walk(join(ROOT, "src"), [".ts"]).filter((f) => !/[\\/]sheets[\\/].*classic/.test(f));
    const hits = scan(files, SRC_RULES, COMPAT).filter((h) => !(h.includes("getData") && /classic|v1/i.test(h)));
    expect(hits).toEqual([]);
  });

  it("templates não usam helpers removidos no v14", () => {
    expect(scan(walk(join(ROOT, "templates"), [".hbs", ".html"]), TEMPLATE_RULES)).toEqual([]);
  });

  it("a camada de compatibilidade tem a alternativa moderna antes do legado", () => {
    const compat = readFileSync(join(ROOT, "src/foundry/compat.ts"), "utf8");
    expect(compat).toMatch(/foundry\.applications|ns\(\)\.applications/);
  });
});
