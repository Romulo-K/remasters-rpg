export const getOwnedItemFromEvent = (actor, event) => {
    if (!actor)
        return null;
    const trigger = event.currentTarget ??
        event.target?.closest("[data-id]");
    if (!trigger)
        return null;
    const id = String(trigger.dataset.id ?? "").trim();
    if (!id)
        return null;
    return actor.items?.get(id) ?? null;
};
export const confirmDeleteItem = async (item, config = {}) => {
    if (!item)
        return false;
    const title = config.title ??
        (config.titleKey ? game.i18n.localize(config.titleKey) : game.i18n.localize("Delete"));
    const content = config.content ??
        (config.bodyKey
            ? `<p>${game.i18n.format(config.bodyKey, { name: item.name, ...(config.bodyData ?? {}) })}</p>`
            : `<p>${game.i18n.format("RMRPG.Actor.Inventory.DeleteConfirmBody", { name: item.name })}</p>`);
    return Dialog.confirm({
        title,
        content
    });
};
