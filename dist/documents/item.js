import { getTextEditor, ItemDocument } from "../foundry/compat.js";
const ABILITY_DEFAULT_IMG = "systems/remasters-rpg/assets/icons/spiky-explosion.png";
const ICONS = "systems/remasters-rpg/assets/icons";
/** Ícone padrão por tipo de item (ícones próprios do sistema). */
export const DEFAULT_ITEM_ICONS = {
    weapon: `${ICONS}/arma-corpo-a-corpo.svg`,
    consumable: `${ICONS}/equipamento.svg`,
    item: `${ICONS}/equipamento.svg`,
    misc: `${ICONS}/equipamento.svg`,
    feat: `${ICONS}/vantagem.svg`,
    acao: `${ICONS}/golpe-especial.svg`,
    "category-effect": `${ICONS}/categoria-criacao.svg`,
    ability: ABILITY_DEFAULT_IMG
};
export class RMRPGItem extends ItemDocument {
    /** Item novo sem imagem escolhida recebe o ícone do tipo. */
    static getDefaultArtwork(itemData = {}) {
        const img = DEFAULT_ITEM_ICONS[String(itemData?.type ?? "")];
        return img ? { img } : super.getDefaultArtwork?.call(this, itemData) ?? { img: "icons/svg/item-bag.svg" };
    }
    async _preCreate(data, options, user) {
        await super._preCreate(data, options, user);
        const itemType = String(data?.type ?? this.type ?? "");
        if (itemType !== "ability")
            return;
        const currentImg = String(data?.img ?? this.img ?? "").trim();
        if (currentImg && currentImg !== "icons/svg/item-bag.svg")
            return;
        this.updateSource({ img: ABILITY_DEFAULT_IMG });
    }
    get chatData() {
        const description = getTextEditor().enrichHTML(this.system.description || "", {
            async: false
        });
        return {
            description
        };
    }
}
