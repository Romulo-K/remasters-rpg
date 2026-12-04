export { escapeHtml } from "../../utils/text.js";
import { collectTagNames } from "../../utils/tags.js";

const HTML_ENTITY_REPLACEMENTS: Array<[RegExp, string]> = [
  [/&nbsp;/gi, " "],
  [/&amp;/gi, "&"],
  [/&lt;/gi, "<"],
  [/&gt;/gi, ">"],
  [/&#39;/gi, "'"],
  [/&quot;/gi, '"']
];

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .trim();

export const toPlainText = (value: unknown) => {
  let text = normalizeText(value);
  for (const [pattern, replacement] of HTML_ENTITY_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim();
};

export const collectItemTags = (item: any) => {
  const rawTags = Array.isArray(item?.system?.tags) ? item.system.tags : [];
  return collectTagNames([item?.type, ...rawTags]);
};

export const getItemDescriptionText = (item: any) => toPlainText(item?.system?.description);
