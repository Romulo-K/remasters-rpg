import { ChatMessage, enrichHTML } from "../../../foundry/compat.js";
import { collectItemTags } from "../item-summary.js";
import { renderChatCard } from "../../../ui/chat/render.js";
export const sendInventoryItemToChat = async (sheet, item) => {
    const tags = collectItemTags(item);
    const description = await enrichHTML(String(item.system?.description ?? ""), { async: true });
    const content = await renderChatCard("inventory-item", {
        itemName: String(item.name ?? "-"),
        tagsLabel: game.i18n.localize("RMRPG.Common.Tags"),
        tags,
        hasTags: tags.length > 0,
        description
    });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sheet.actor }),
        content
    });
};
