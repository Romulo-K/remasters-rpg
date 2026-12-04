import { ChatMessage } from "../foundry/compat.js";
import { getChatMeta, renderChatCard } from "../ui/chat/render.js";
/** Publica um cartão simples no chat (usos de PP, descanso, avisos de regra). */
export const postNotice = async (actor, data) => {
    const lines = (data.lines ?? []).map((line) => ({ label: String(line.label), value: String(line.value) }));
    const content = await renderChatCard("notice", {
        ...getChatMeta(actor),
        title: data.title,
        subtitle: data.subtitle ?? "",
        description: data.description ?? "",
        lines,
        hasLines: lines.length > 0,
        total: data.total ?? "",
        cardClass: data.cardClass ?? ""
    });
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });
};
