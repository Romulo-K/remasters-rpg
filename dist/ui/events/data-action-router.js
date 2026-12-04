const ROUTER_KEY = "__rmrpgDataActionRouter";
const resolveRootElement = (root) => {
    if (root?.jquery) {
        return root.get(0) ?? null;
    }
    return root;
};
const getRouterState = (root) => {
    const existing = root[ROUTER_KEY];
    if (existing)
        return existing;
    const state = { handlers: {} };
    root[ROUTER_KEY] = state;
    root.addEventListener("click", async (event) => {
        const target = event.target;
        const trigger = target?.closest("[data-action]");
        if (!trigger)
            return;
        if (!root.contains(trigger))
            return;
        const action = String(trigger.dataset.action ?? "").trim();
        if (!action)
            return;
        const handler = state.handlers[action];
        if (!handler)
            return;
        await handler(event, trigger);
    });
    return state;
};
export const bindDataActions = (root, handlers) => {
    const rootElement = resolveRootElement(root);
    if (!rootElement)
        return;
    const router = getRouterState(rootElement);
    for (const [action, handler] of Object.entries(handlers)) {
        router.handlers[action] = handler;
    }
};
/**
 * Contêiner do conteúdo de uma aba da ficha.
 * Atenção: o link da barra de navegação também tem `data-tab`, por isso a busca exige a classe `.tab`.
 */
export const getTabContentRoot = (html, tab) => {
    const root = resolveRootElement(html);
    if (!root)
        return null;
    return root.querySelector(`.tab[data-tab='${tab}']`) ?? null;
};
export const toggleExpandedRow = (button, rowSelector, aria = "aria-expanded") => {
    const row = button.closest(rowSelector);
    if (!row)
        return;
    const expanded = row.classList.toggle("is-expanded");
    button.setAttribute(aria, expanded ? "true" : "false");
};
