import { ChatMessage } from "../foundry/compat.js";
import { getChatMeta, renderChatCard } from "../ui/chat/render.js";

export type NoticeLine = { label: string; value: string | number };

/** Publica um cartão simples no chat (usos de PP, descanso, avisos de regra). */
export const postNotice = async (
  actor: any,
  data: { title: string; subtitle?: string; description?: string; lines?: NoticeLine[]; total?: string | number; cardClass?: string }
) => {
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
