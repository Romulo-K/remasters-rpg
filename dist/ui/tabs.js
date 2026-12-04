const escapeValue = (value) => value.replace(/["\\]/g, "\\$&");
export const activateTab = (root, group, tab, state) => {
    const selectorGroup = escapeValue(group);
    const navs = Array.from(root.querySelectorAll(`nav.tabs[data-group="${selectorGroup}"]`));
    for (const nav of navs) {
        for (const item of Array.from(nav.querySelectorAll("[data-tab]"))) {
            const active = item.dataset.tab === tab;
            item.classList.toggle("active", active);
            item.setAttribute("aria-selected", active ? "true" : "false");
        }
    }
    for (const content of Array.from(root.querySelectorAll(`.tab[data-group="${selectorGroup}"]`))) {
        content.classList.toggle("active", content.dataset.tab === tab);
    }
    if (state)
        state[group] = tab;
};
export const bindSheetTabs = (root, state, defaults = {}) => {
    if (!root)
        return;
    const navs = Array.from(root.querySelectorAll("nav.tabs[data-group]"));
    for (const nav of navs) {
        const group = String(nav.dataset.group ?? "");
        if (!group)
            continue;
        const available = Array.from(nav.querySelectorAll("[data-tab]"))
            .map((item) => String(item.dataset.tab ?? ""))
            .filter(Boolean);
        if (!available.length)
            continue;
        const wanted = state[group] ?? defaults[group];
        const initial = wanted && available.includes(wanted) ? wanted : available[0];
        activateTab(root, group, initial, state);
        nav.setAttribute("role", "tablist");
        nav.addEventListener("click", (event) => {
            const item = event.target?.closest("[data-tab]");
            if (!item || !nav.contains(item))
                return;
            event.preventDefault();
            const tab = String(item.dataset.tab ?? "");
            if (tab)
                activateTab(root, group, tab, state);
        });
    }
};
