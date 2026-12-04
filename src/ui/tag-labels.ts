/**
 * Etiquetas internas (ids em inglês ou sem acento, usadas pela lógica) exibidas em português.
 * O id salvo no item não muda; só o texto mostrado.
 */
const TAG_LABEL_KEYS: Record<string, string> = {
  weapon: "RMRPG.Tags.weapon",
  ability: "RMRPG.Tags.ability",
  "category-effect": "RMRPG.Tags.category-effect",
  feat: "RMRPG.Tags.feat",
  acao: "RMRPG.Tags.acao",
  ataque: "RMRPG.Tags.ataque",
  reacao: "RMRPG.Tags.reacao",
  item: "RMRPG.Tags.item",
  consumable: "RMRPG.Tags.consumable",
  misc: "RMRPG.Tags.misc",
  destruicao: "RMRPG.Tags.destruicao",
  area: "RMRPG.Tags.area",
  condicao: "RMRPG.Tags.condicao",
  cuidadosa: "RMRPG.Tags.cuidadosa"
};

export const tagLabel = (name: unknown) => {
  const raw = String(name ?? "").trim();
  const key = TAG_LABEL_KEYS[raw.toLowerCase()];
  if (!key) return raw;
  const localized = game.i18n.localize(key);
  return localized === key ? raw : localized;
};

/** Helper de template: {{rmrpgTag nome}}. */
export const registerTagLabelHelper = () => {
  const handlebars = (globalThis as any).Handlebars;
  handlebars?.registerHelper?.("rmrpgTag", (name: unknown) => tagLabel(name));
};
