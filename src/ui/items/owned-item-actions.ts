type DeleteConfig = {
  title?: string;
  content?: string;
  titleKey?: string;
  bodyKey?: string;
  bodyData?: Record<string, unknown>;
};

export const getOwnedItemFromEvent = (actor: any, event: Event): any | null => {
  if (!actor) return null;

  const trigger = (event.currentTarget as HTMLElement | null) ??
    ((event.target as HTMLElement | null)?.closest("[data-id]") as HTMLElement | null);
  if (!trigger) return null;

  const id = String(trigger.dataset.id ?? "").trim();
  if (!id) return null;

  return actor.items?.get(id) ?? null;
};

export const confirmDeleteItem = async (item: any, config: DeleteConfig = {}): Promise<boolean> => {
  if (!item) return false;

  const title =
    config.title ??
    (config.titleKey ? game.i18n.localize(config.titleKey) : game.i18n.localize("Delete"));

  const content =
    config.content ??
    (config.bodyKey
      ? `<p>${game.i18n.format(config.bodyKey, { name: item.name, ...(config.bodyData ?? {}) })}</p>`
      : `<p>${game.i18n.format("RMRPG.Actor.Inventory.DeleteConfirmBody", { name: item.name })}</p>`);

  return Dialog.confirm({
    title,
    content
  });
};
