type DataActionHandler = (event: Event, trigger: HTMLElement) => void | Promise<void>;

type DataActionHandlerMap = Record<string, DataActionHandler>;

const ROUTER_KEY = "__rmrpgDataActionRouter";

const resolveRootElement = (root: JQuery | HTMLElement) => {
  if ((root as any)?.jquery) {
    return (root as JQuery).get(0) ?? null;
  }
  return root as HTMLElement;
};

const getRouterState = (root: HTMLElement): { handlers: DataActionHandlerMap } => {
  const existing = (root as any)[ROUTER_KEY] as { handlers: DataActionHandlerMap } | undefined;
  if (existing) return existing;

  const state = { handlers: {} as DataActionHandlerMap };
  (root as any)[ROUTER_KEY] = state;

  root.addEventListener("click", async (event: Event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest("[data-action]") as HTMLElement | null;
    if (!trigger) return;
    if (!root.contains(trigger)) return;

    const action = String(trigger.dataset.action ?? "").trim();
    if (!action) return;
    const handler = state.handlers[action];
    if (!handler) return;

    await handler(event, trigger);
  });

  return state;
};

export const bindDataActions = (root: JQuery | HTMLElement, handlers: DataActionHandlerMap): void => {
  const rootElement = resolveRootElement(root);
  if (!rootElement) return;

  const router = getRouterState(rootElement);
  for (const [action, handler] of Object.entries(handlers)) {
    router.handlers[action] = handler;
  }
};

/**
 * Contêiner do conteúdo de uma aba da ficha.
 * Atenção: o link da barra de navegação também tem `data-tab`, por isso a busca exige a classe `.tab`.
 */
export const getTabContentRoot = (html: JQuery | HTMLElement, tab: string): HTMLElement | null => {
  const root = resolveRootElement(html);
  if (!root) return null;
  return (root.querySelector(`.tab[data-tab='${tab}']`) as HTMLElement | null) ?? null;
};

export const toggleExpandedRow = (button: HTMLElement, rowSelector: string, aria: string = "aria-expanded"): void => {
  const row = button.closest(rowSelector);
  if (!row) return;

  const expanded = row.classList.toggle("is-expanded");
  button.setAttribute(aria, expanded ? "true" : "false");
};
