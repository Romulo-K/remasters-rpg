export const applyFeatItemContext = (context) => {
    const rankLabel = game.i18n.localize("RMRPG.Item.Feat.Rank");
    context.rankOptions = [
        { value: "D", label: `${rankLabel} D` },
        { value: "C", label: `${rankLabel} C` },
        { value: "B", label: `${rankLabel} B` },
        { value: "A", label: `${rankLabel} A` },
        { value: "S", label: `${rankLabel} S` }
    ];
};
