export const applyActionItemContext = (context) => {
    context.action = {
        cost: String(context.system.action?.cost ?? "1")
    };
    context.actionCostOptions = [
        { value: "free", label: game.i18n.localize("RMRPG.Item.Action.Cost.Free") },
        { value: "1", label: game.i18n.localize("RMRPG.Item.Action.Cost.One") },
        { value: "2", label: game.i18n.localize("RMRPG.Item.Action.Cost.Two") },
        { value: "3", label: game.i18n.localize("RMRPG.Item.Action.Cost.Three") },
        { value: "reaction", label: game.i18n.localize("RMRPG.Item.Action.Cost.Reaction") }
    ];
};
