/**
 * Controle de abas próprio, igual para fichas V1 e V2.
 * Marcação esperada (já usada nos templates):
 *   <nav class="tabs" data-group="primary"><a class="item" data-tab="main">…</a></nav>
 *   <div class="tab" data-group="primary" data-tab="main">…</div>
 * `state` guarda a aba ativa de cada grupo e sobrevive aos re-renders da ficha.
 */
export type TabState = Record<string, string>;

const escapeValue = (value: string) => value.replace(/["\\]/g, "\\$&");

export const activateTab = (root: HTMLElement, group: string, tab: string, state?: TabState) => {
  const selectorGroup = escapeValue(group);
  const navs = Array.from(root.querySelectorAll<HTMLElement>(`nav.tabs[data-group="${selectorGroup}"]`));
  for (const nav of navs) {
    for (const item of Array.from(nav.querySelectorAll<HTMLElement>("[data-tab]"))) {
      const active = item.dataset.tab === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", active ? "true" : "false");
    }
  }
  for (const content of Array.from(root.querySelectorAll<HTMLElement>(`.tab[data-group="${selectorGroup}"]`))) {
    content.classList.toggle("active", content.dataset.tab === tab);
  }
  if (state) state[group] = tab;
};

export const bindSheetTabs = (root: HTMLElement | null | undefined, state: TabState, defaults: TabState = {}) => {
  if (!root) return;
  const navs = Array.from(root.querySelectorAll<HTMLElement>("nav.tabs[data-group]"));
  for (const nav of navs) {
    const group = String(nav.dataset.group ?? "");
    if (!group) continue;
    const available = Array.from(nav.querySelectorAll<HTMLElement>("[data-tab]"))
      .map((item) => String(item.dataset.tab ?? ""))
      .filter(Boolean);
    if (!available.length) continue;

    const wanted = state[group] ?? defaults[group];
    const initial = wanted && available.includes(wanted) ? wanted : available[0];
    activateTab(root, group, initial, state);

    nav.setAttribute("role", "tablist");
    nav.addEventListener("click", (event) => {
      const item = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-tab]");
      if (!item || !nav.contains(item)) return;
      event.preventDefault();
      const tab = String(item.dataset.tab ?? "");
      if (tab) activateTab(root, group, tab, state);
    });
  }
};
