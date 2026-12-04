export type MajorTag = {
  name: string;
  tooltip: string;
};

// Sugestões de etiquetas (o tooltip é uma chave de tradução).
export const MAJOR_TAGS: MajorTag[] = [
  { name: "weapon", tooltip: "RMRPG.TagHints.weapon" },
  { name: "ability", tooltip: "RMRPG.TagHints.ability" },
  { name: "category-effect", tooltip: "RMRPG.TagHints.category-effect" },
  { name: "feat", tooltip: "RMRPG.TagHints.feat" },
  { name: "acao", tooltip: "RMRPG.TagHints.acao" },
  { name: "ataque", tooltip: "RMRPG.TagHints.ataque" },
  { name: "reacao", tooltip: "RMRPG.TagHints.reacao" },
  { name: "item", tooltip: "RMRPG.TagHints.item" },
  { name: "consumable", tooltip: "RMRPG.TagHints.consumable" },
  { name: "misc", tooltip: "RMRPG.TagHints.misc" }
];
