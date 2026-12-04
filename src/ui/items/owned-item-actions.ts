import { DialogV1 } from "../../foundry/compat.js";
type DeleteConfig = {
  title?: string;
  content?: string;
  titleKey?: string;
  bodyKey?: string;
  bodyData?: Record<string, unknown>;
};

/**
 * Resolve o item do ator a partir do elemento clicado.
 * Os cliques chegam por delegação (o ouvinte fica na aba inteira), então `event.currentTarget`
 * é o contêiner e não o botão: o id precisa vir do elemento clicado (`event.target`) ou do
 * botão disparador informado pelo roteador.
 */
export const getOwnedItemFromEvent = (actor: any, event: Event, trigger?: HTMLElement | null): any | null => {
  if (!actor) return null;

  const source =
    (trigger?.closest?.("[data-id]") as HTMLElement | null) ??
    ((event.target as HTMLElement | null)?.closest?.("[data-id]") as HTMLElement | null) ??
    ((event.currentTarget as HTMLElement | null)?.closest?.("[data-id]") as HTMLElement | null);
  if (!source) return null;

  const id = String(source.dataset.id ?? "").trim();
  if (!id) return null;

  return actor.items?.get(id) ?? null;
};

export const confirmDeleteItem = async (item: any, config: DeleteConfig = {}): Promise<boolean> => {
  if (!item) return false;

  const title =
    config.title ??
    (config.titleKey ? game.i18n.localize(config.titleKey) : game.i18n.localize("RMRPG.Common.Delete"));

  const content =
    config.content ??
    (config.bodyKey
      ? `<p>${game.i18n.format(config.bodyKey, { name: item.name, ...(config.bodyData ?? {}) })}</p>`
      : `<p>${game.i18n.format("RMRPG.Actor.Inventory.DeleteConfirmBody", { name: item.name })}</p>`);

  return DialogV1.confirm({
    title,
    content
  });
};
