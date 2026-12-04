import { SYSTEM_ID } from "../../constants.js";
import { renderTemplate } from "../../foundry/compat.js";
const CHAT_CARD_TEMPLATE_ROOT = `systems/${SYSTEM_ID}/templates/chat/cards`;
export const getChatMeta = (actor) => ({
    actorName: String(actor?.name ?? "-"),
    actorImg: String(actor?.img ?? "icons/svg/mystery-man.svg"),
    createdBy: String(game.user?.name ?? "-")
});
export const renderChatCard = async (templateName, data) => renderTemplate(`${CHAT_CARD_TEMPLATE_ROOT}/${templateName}.hbs`, data);
