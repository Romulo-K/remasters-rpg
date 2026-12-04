/**
 * Ficha de celular (Etapa 13): gestos e atalhos por cima da ficha normal.
 * - Deslizar o dedo para os lados troca de aba (na ordem da barra de abas).
 * - Aba "Rápido": testes, ataques, habilidades e treinamentos em botões grandes. Cada botão
 *   aciona o botão original da ficha, então as regras e diálogos são exatamente os mesmos.
 * - Toque longo numa linha (item, ataque, vantagem, treinamento) abre um menu com as ações dela.
 * - Elementos com data-proxy="seletor" (barra de status) acionam o primeiro elemento do seletor.
 * Só é ligado quando o modo celular está ativo (src/ui/mobile.ts).
 */

export const SWIPE_MIN_DISTANCE = 60;
export const SWIPE_MAX_DURATION = 700;
export const LONG_PRESS_MS = 480;
const LONG_PRESS_TOLERANCE = 10;

/** -1 = aba anterior (dedo para a direita), 1 = próxima (dedo para a esquerda), 0 = não é deslize. */
export const swipeDirection = (dx: number, dy: number, durationMs: number): -1 | 0 | 1 => {
  if (durationMs > SWIPE_MAX_DURATION) return 0;
  if (Math.abs(dx) < SWIPE_MIN_DISTANCE) return 0;
  if (Math.abs(dx) < Math.abs(dy) * 1.6) return 0;
  return dx < 0 ? 1 : -1;
};

/** Aba vizinha na ordem da barra; sem dar a volta. */
export const neighborTab = (tabs: string[], current: string, direction: -1 | 0 | 1): string | null => {
  if (!direction) return null;
  const index = tabs.indexOf(current);
  if (index < 0) return null;
  return tabs[index + direction] ?? null;
};

const collapse = (text: string | null | undefined) => String(text ?? "").replace(/\s+/g, " ").trim();

export type MenuEntry = { label: string; icon: string; danger: boolean; target: HTMLElement };

/** Linhas que ganham menu de toque longo. */
export const LONG_PRESS_ROWS = ".equipment-row, .action-item-row, .feat-row, .skill-row, .condition-row, .active-ability-row";
const ROW_TITLE = ".item-name, .action-item-name, .feat-name, .skill-label-text, .condition-name, .active-ability-name";
/** Ações que não fazem sentido no menu (o próprio toque já faz). */
const MENU_SKIP = new Set(["item-toggle-details", "editImage"]);

export const rowMenuTitle = (row: Element) => collapse(row.querySelector(ROW_TITLE)?.textContent) || collapse(row.getAttribute("title"));

/** Ações de uma linha, na ordem em que aparecem, com rótulo e ícone tirados do próprio botão. */
export const rowMenuEntries = (row: Element): MenuEntry[] => {
  const entries: MenuEntry[] = [];
  for (const el of Array.from(row.querySelectorAll<HTMLElement>("[data-action]"))) {
    if (el.closest(".item-details, .feat-details")) continue;
    if ((el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") continue;
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") continue;
    const action = String(el.dataset.action ?? "");
    if (!action || MENU_SKIP.has(action)) continue;
    const label = collapse(el.getAttribute("aria-label")) || collapse(el.getAttribute("title")) || collapse(el.textContent);
    if (!label) continue;
    const icon = el.querySelector("i")?.className ?? "";
    const danger = /delete|remove/.test(action);
    entries.push({ label, icon, danger, target: el });
  }
  return entries;
};

const t = (key: string) => {
  try {
    return game.i18n.localize(key);
  } catch {
    return key;
  }
};

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

/** Botão que repassa o toque para o botão original da ficha. */
const proxyButton = (original: HTMLElement, label: string, className: string) => {
  const button = make("button", className);
  button.type = "button";
  const icon = original.querySelector("i");
  if (icon) {
    const clone = make("i", icon.className);
    clone.setAttribute("aria-hidden", "true");
    button.append(clone);
  }
  button.append(make("span", "", label));
  if ((original as HTMLButtonElement).disabled) button.disabled = true;
  button.addEventListener("click", (event) => {
    event.preventDefault();
    original.click();
  });
  return button;
};

const section = (titleKey: string, icon: string) => {
  const box = make("section", "quick-section");
  const title = make("h3", "quick-title");
  const i = make("i", icon);
  i.setAttribute("aria-hidden", "true");
  title.append(i, document.createTextNode(` ${t(titleKey)}`));
  box.append(title);
  return box;
};

/** Monta a aba "Rápido" a partir do que já está na ficha. */
export const buildQuickTab = (root: HTMLElement) => {
  const host = root.querySelector<HTMLElement>(".quick-tab .quick-content");
  if (!host) return;
  host.replaceChildren();

  // Testes: Iniciativa, atributos secundários, Reiki e o comando do Aliado.
  const checks = Array.from(root.querySelectorAll<HTMLElement>(".initiative-card [data-action='roll-derived'], .derived-card [data-action='roll-derived'], .reiki-card [data-action='roll-reiki'], .tab[data-tab='summon'] [data-action='summon-command']"));
  if (checks.length) {
    const box = section("RMRPG.Mobile.Quick.Checks", "fas fa-dice-d20");
    const grid = make("div", "quick-grid");
    for (const el of checks) grid.append(proxyButton(el, collapse(el.textContent), "quick-chip"));
    box.append(grid);
    host.append(box);
  }

  // Ataques: um cartão por ataque com os mesmos botões (Atacar, Dano, Dano crítico...).
  const attackRows = Array.from(root.querySelectorAll<HTMLElement>(".tab[data-tab='actions'] .attack-item-row"));
  if (attackRows.length) {
    const box = section("RMRPG.Mobile.Quick.Attacks", "fas fa-hand-fist");
    for (const row of attackRows) {
      const buttons = Array.from(row.querySelectorAll<HTMLElement>(".attack-btn"));
      if (!buttons.length) continue;
      const card = make("div", "quick-card");
      card.append(make("div", "quick-card-name", rowMenuTitle(row)));
      const actions = make("div", "quick-card-actions");
      for (const el of buttons) {
        const kind = Array.from(el.classList).find((c) => c.startsWith("attack-btn-")) ?? "";
        actions.append(proxyButton(el, collapse(el.textContent), `quick-action ${kind}`));
      }
      card.append(actions);
      box.append(card);
    }
    host.append(box);
  }

  // Habilidades: nome, custo e Conjurar.
  const abilityRows = Array.from(root.querySelectorAll<HTMLElement>(".ability-row"));
  if (abilityRows.length) {
    const box = section("RMRPG.Mobile.Quick.Abilities", "fas fa-bolt");
    for (const row of abilityRows) {
      const cast = row.querySelector<HTMLElement>(".ability-cast");
      if (!cast) continue;
      const card = make("div", "quick-card quick-card-inline");
      const name = make("div", "quick-card-name", rowMenuTitle(row));
      const cost = collapse(row.querySelector(".item-cost")?.textContent);
      if (cost) name.append(make("span", "quick-cost", `${cost} ${t("RMRPG.Mobile.Quick.Cost")}`));
      card.append(name, proxyButton(cast, collapse(cast.textContent), "quick-action ability-cast-proxy"));
      box.append(card);
    }
    host.append(box);
  }

  // Treinamentos: botões de rolagem em duas colunas.
  const skills = Array.from(root.querySelectorAll<HTMLElement>(".skill-row [data-action='roll-skill']"));
  if (skills.length) {
    const box = section("RMRPG.Mobile.Quick.Skills", "fas fa-graduation-cap");
    const grid = make("div", "quick-grid quick-grid-skills");
    for (const el of skills) {
      const row = el.closest(".skill-row");
      const trained = Boolean((row?.querySelector(".skill-trained-toggle") as HTMLInputElement | null)?.checked);
      const chip = proxyButton(el, collapse(el.textContent), `quick-chip${trained ? " is-trained" : ""}`);
      grid.append(chip);
    }
    box.append(grid);
    host.append(box);
  }

  if (!host.children.length) host.append(make("p", "quick-empty", t("RMRPG.Mobile.Quick.Empty")));
  host.append(make("p", "quick-hint", t("RMRPG.Mobile.LongPressHint")));
};

/** Barra de status e outros atalhos declarados no template com data-proxy. */
const bindProxies = (root: HTMLElement) => {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>("[data-proxy]"))) {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      const target = root.querySelector<HTMLElement>(String(el.dataset.proxy ?? ""));
      target?.click();
    });
  }
};

const PRIMARY_NAV = "nav.sheet-tabs[data-group='primary']";

const tabOrder = (nav: HTMLElement) =>
  Array.from(nav.querySelectorAll<HTMLElement>(".item[data-tab]"))
    .filter((item) => item.classList.contains("active") || getComputedStyle(item).display !== "none")
    .map((item) => String(item.dataset.tab ?? ""));

const activeTab = (nav: HTMLElement) => String(nav.querySelector<HTMLElement>(".item.active")?.dataset.tab ?? "");

/** Troca a aba clicando no item da barra (vale para o controle das fichas V2 e V1) e anima a entrada. */
export const goToNavTab = (nav: HTMLElement, tab: string, direction: -1 | 0 | 1 = 0, scroller?: HTMLElement | null, animated?: HTMLElement | null) => {
  const item = nav.querySelector<HTMLElement>(`.item[data-tab="${tab}"]`);
  if (!item) return false;
  item.click();
  if (scroller) scroller.scrollTop = 0;
  item.scrollIntoView?.({ block: "nearest", inline: "center" });
  if (animated && direction) {
    animated.classList.remove("swipe-from-left", "swipe-from-right");
    void animated.offsetWidth;
    animated.classList.add(direction > 0 ? "swipe-from-right" : "swipe-from-left");
  }
  return true;
};

const scrollToTop = (root: HTMLElement) => {
  const scroller = root.querySelector<HTMLElement>(".rmrpg-actor-sheet");
  if (scroller) scroller.scrollTop = 0;
};

export const goToTab = (root: HTMLElement, tab: string, direction: -1 | 0 | 1 = 0) => {
  const nav = root.querySelector<HTMLElement>(PRIMARY_NAV);
  if (!nav) return false;
  const sheet = root.querySelector<HTMLElement>(".rmrpg-actor-sheet");
  return goToNavTab(nav, tab, direction, sheet, sheet);
};

/** O toque começou num lugar que já usa gesto horizontal (campo, barra que rola para o lado...). */
const ignoresSwipe = (target: EventTarget | null, boundary: HTMLElement) => {
  let el = target as HTMLElement | null;
  if (!el?.closest) return true;
  if (el.closest("input, textarea, select, [contenteditable='true'], prose-mirror, nav.tabs, .mobile-row-menu, .mobile-status, .value-bar")) return true;
  while (el && el !== boundary) {
    const style = getComputedStyle(el);
    if (/(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2) return true;
    el = el.parentElement;
  }
  return false;
};

/** Deslizar o dedo em `area` troca as abas de `nav` (na ordem da barra). */
export const bindTabSwipe = (area: HTMLElement | null, getNav: () => HTMLElement | null, onChange?: (tab: string, direction: -1 | 1) => void) => {
  if (!area) return;
  let start: { x: number; y: number; time: number } | null = null;
  area.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1 || ignoresSwipe(event.target, area)) {
        start = null;
        return;
      }
      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    },
    { passive: true }
  );
  // Gesto claramente horizontal: o navegador não deve rolar nem tratar como "voltar página".
  area.addEventListener(
    "touchmove",
    (event) => {
      if (!start || event.touches.length !== 1 || !event.cancelable) return;
      const touch = event.touches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.6) event.preventDefault();
    },
    { passive: false }
  );
  area.addEventListener(
    "touchend",
    (event) => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const direction = swipeDirection(touch.clientX - start.x, touch.clientY - start.y, Date.now() - start.time);
      start = null;
      const nav = getNav();
      if (!nav || !direction) return;
      const next = neighborTab(tabOrder(nav), activeTab(nav), direction);
      if (next) onChange?.(next, direction);
    },
    { passive: true }
  );
};

const closeMenu = (root: HTMLElement) => root.querySelector(".mobile-row-menu")?.remove();

export const openRowMenu = (root: HTMLElement, row: HTMLElement) => {
  const entries = rowMenuEntries(row);
  if (!entries.length) return false;
  closeMenu(root);
  const host = root.querySelector<HTMLElement>(".rmrpg-sheet") ?? root;

  const overlay = make("div", "mobile-row-menu");
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  const panel = make("div", "mobile-row-menu-panel");
  const title = rowMenuTitle(row);
  if (title) panel.append(make("div", "mobile-row-menu-title", title));

  for (const entry of entries) {
    const button = make("button", `mobile-row-menu-item${entry.danger ? " is-danger" : ""}`);
    button.type = "button";
    if (entry.icon) {
      const i = make("i", entry.icon);
      i.setAttribute("aria-hidden", "true");
      button.append(i);
    }
    button.append(make("span", "", entry.label));
    button.addEventListener("click", (event) => {
      event.preventDefault();
      overlay.remove();
      entry.target.click();
    });
    panel.append(button);
  }

  const cancel = make("button", "mobile-row-menu-item is-cancel", t("RMRPG.Mobile.Menu.Cancel"));
  cancel.type = "button";
  cancel.addEventListener("click", () => overlay.remove());
  panel.append(cancel);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) overlay.remove();
  });
  overlay.append(panel);
  host.append(overlay);
  (panel.querySelector("button") as HTMLButtonElement | null)?.focus({ preventScroll: true });
  return true;
};

const boundRoots = new WeakSet<HTMLElement>();

const bindLongPress = (root: HTMLElement) => {
  // O elemento raiz da ficha V2 sobrevive aos re-renders: liga uma vez só.
  if (boundRoots.has(root)) return;
  boundRoots.add(root);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let origin: { x: number; y: number } | null = null;
  let openedByPress = false;
  let swallowClickUntil = 0;
  const cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    origin = null;
  };

  root.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, .mobile-row-menu")) return;
    const row = target?.closest<HTMLElement>(LONG_PRESS_ROWS);
    if (!row || !root.contains(row)) return;
    cancel();
    origin = { x: event.clientX, y: event.clientY };
    timer = setTimeout(() => {
      timer = null;
      if (openRowMenu(root, row)) {
        openedByPress = true;
        (globalThis.navigator as any)?.vibrate?.(12);
      }
    }, LONG_PRESS_MS);
  });
  root.addEventListener("pointermove", (event) => {
    if (!origin) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > LONG_PRESS_TOLERANCE) cancel();
  });
  // Ao soltar o dedo depois de abrir o menu, o navegador ainda manda um "click" no ponto do toque:
  // ele não pode fechar o menu nem acionar o que estiver embaixo.
  root.addEventListener(
    "pointerup",
    () => {
      if (openedByPress) swallowClickUntil = Date.now() + 450;
      openedByPress = false;
    },
    true
  );
  for (const type of ["pointerup", "pointercancel", "dragstart", "scroll"]) root.addEventListener(type, cancel, true);

  root.addEventListener(
    "click",
    (event) => {
      if (Date.now() > swallowClickUntil) return;
      swallowClickUntil = 0;
      event.preventDefault();
      event.stopPropagation();
    },
    true
  );
  root.addEventListener("contextmenu", (event) => {
    if ((event.target as HTMLElement | null)?.closest(LONG_PRESS_ROWS)) event.preventDefault();
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu(root);
  });
};

/** Liga tudo numa ficha de ator já desenhada. Chamar a cada render (o DOM é novo). */
export const bindMobileActorSheet = (root: HTMLElement | null | undefined) => {
  if (!root?.querySelector(".rmrpg-actor-sheet.is-mobile")) return;
  buildQuickTab(root);
  bindProxies(root);
  const sheet = root.querySelector<HTMLElement>(".rmrpg-actor-sheet");
  bindTabSwipe(sheet, () => root.querySelector<HTMLElement>(PRIMARY_NAV), (tab, direction) => goToTab(root, tab, direction));
  bindLongPress(root);
  // Ao trocar de aba pela barra, volta ao topo da ficha.
  root.querySelector(PRIMARY_NAV)?.addEventListener("click", (event) => {
    if ((event.target as HTMLElement | null)?.closest("[data-tab]")) scrollToTop(root);
  });
};

/**
 * Ficha de item no celular (Etapa 14): deslizar troca as abas internas (Descrição, Detalhes...) e a troca
 * volta ao topo da ficha. O resto (tela cheia, abas presas, campos grandes) é CSS.
 */
export const bindMobileItemSheet = (root: HTMLElement | null | undefined) => {
  const sheet = root?.querySelector<HTMLElement>(".rmrpg-item-sheet.is-mobile");
  if (!sheet) return;
  const body = sheet.querySelector<HTMLElement>(":scope > .sheet-body");
  const navOf = () => sheet.querySelector<HTMLElement>("nav.tabs[data-group]");
  bindTabSwipe(body, navOf, (tab, direction) => {
    const nav = navOf();
    if (nav) goToNavTab(nav, tab, direction, body, sheet);
  });
  navOf()?.addEventListener("click", (event) => {
    if ((event.target as HTMLElement | null)?.closest("[data-tab]") && body) body.scrollTop = 0;
  });
};
