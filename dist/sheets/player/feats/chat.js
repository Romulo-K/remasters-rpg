import { ChatMessage, enrichHTML } from "../../../foundry/compat.js";
import { getChatMeta, renderChatCard } from "../../../ui/chat/render.js";
export const sendFeatToChat = async (sheet, item) => {
    const requirements = String(item.system?.requirements ?? "").trim();
    const rank = String(item.system?.rank ?? "").trim();
    const description = await enrichHTML(String(item.system?.description ?? ""), { async: true });
    const content = await renderChatCard("feat", {
        ...getChatMeta(sheet.actor),
        itemName: String(item.name ?? "-"),
        rankLabel: game.i18n.localize("RMRPG.Item.Feat.Rank"),
        rank: rank || "-",
        requirementsLabel: game.i18n.localize("RMRPG.Item.Feat.Requirements"),
        requirements: requirements || "-",
        descriptionLabel: game.i18n.localize("RMRPG.Item.Feat.Description"),
        description: description || "<p>-</p>"
    });
    await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: sheet.actor }),
        content
    });
};
