import { SYSTEM_ID } from "../../constants.js";
const CHAT_CARD_TEMPLATE_ROOT = `systems/${SYSTEM_ID}/templates/chat/cards`;
const renderTemplateFn = globalThis.renderTemplate;
export const getChatMeta = (actor) => ({
    actorName: String(actor?.name ?? "-"),
    actorImg: String(actor?.img ?? "icons/svg/mystery-man.svg"),
    createdBy: String(game.user?.name ?? "-")
});
export const renderChatCard = async (templateName, data) => renderTemplateFn(`${CHAT_CARD_TEMPLATE_ROOT}/${templateName}.hbs`, data);
