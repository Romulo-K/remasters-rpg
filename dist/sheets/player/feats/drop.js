import { fromUuid, fromUuidSync, getDragEventData } from "../../../foundry/compat.js";
import { readItemDragData } from "../../actor/drag.js";
/** Tipo do item arrastado, sem esperar (necessário para decidir se o drop é nosso). */
const peekDroppedItemType = (data) => {
    if (data?.data?.type)
        return String(data.data.type);
    if (!data?.uuid)
        return "";
    try {
        return String(fromUuidSync(data.uuid)?.type ?? "");
    }
    catch {
        return "";
    }
};
/**
 * Soltar uma Vantagem na área de Vantagens.
 * Quando o drop é tratado aqui, a propagação é interrompida para a ficha não criar o item de novo.
 */
export const handleFeatDrop = async (sheet, event) => {
    event.preventDefault();
    if (!sheet.actor)
        return;
    const reorderData = readItemDragData(event);
    if (reorderData?.group === "feats")
        return;
    const data = getDragEventData(event);
    if (!data || data.type !== "Item")
        return;
    if (peekDroppedItemType(data) !== "feat")
        return;
    event.stopPropagation();
    let itemData = data.data;
    if (!itemData && data.uuid) {
        const item = await fromUuid(data.uuid);
        if (item) {
            if (item.parent?.uuid === sheet.actor.uuid)
                return;
            itemData = item.toObject();
        }
    }
    if (!itemData || itemData.type !== "feat")
        return;
    await sheet.actor.createEmbeddedDocuments("Item", [itemData]);
};
