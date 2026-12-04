import { wrapDom } from "../dom.js";
import { foundryGeneration } from "../../foundry/compat.js";
type ChatActionHandler = (event: Event, trigger: HTMLElement) => void | Promise<void>;

const REGISTERED_HOOKS = new Set<string>();

const toMarkerAttribute = (action: string) => `data-rmrpg-bound-${action.replace(/[^a-z0-9_-]/gi, "-")}`;

export const registerChatMessageHook = (
  key: string,
  handler: (chatItem: any, html: JQuery) => void | Promise<void>
) => {
  if (REGISTERED_HOOKS.has(key)) return;
  REGISTERED_HOOKS.add(key);

  // v13+: "renderChatMessageHTML" entrega HTMLElement; "renderChatMessage" (jQuery) sai no v15.
  const generation = foundryGeneration();
  if (generation >= 13) {
    Hooks.on("renderChatMessageHTML", (chatItem: any, element: HTMLElement) => {
      void handler(chatItem, wrapDom(element));
    });
  } else {
    Hooks.on("renderChatMessage", (chatItem: any, html: any) => {
      void handler(chatItem, wrapDom(html));
    });
  }
};

export const bindChatCardActions = (root: HTMLElement, handlers: Record<string, ChatActionHandler>) => {
  for (const [action, handler] of Object.entries(handlers)) {
    const marker = toMarkerAttribute(action);
    const nodes = root.querySelectorAll(`[data-action='${action}']`);

    nodes.forEach((node) => {
      const trigger = node as HTMLElement;
      if (trigger.hasAttribute(marker)) return;
      trigger.setAttribute(marker, "true");
      trigger.addEventListener("click", async (event) => {
        await handler(event, trigger);
      });
    });
  }
};
