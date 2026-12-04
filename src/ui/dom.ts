/**
 * Mini-wrapper de DOM com a parte da API do jQuery que o sistema usa.
 *
 * O Foundry está tirando o jQuery (ApplicationV2 entrega HTMLElement). Em vez de depender do jQuery
 * do núcleo, os listeners recebem este wrapper, que funciona igual nas fichas V2, nas fichas V1
 * (fallback), nos diálogos e nos cartões do chat.
 */
type Handler = (this: HTMLElement, event: any) => unknown;

const isElement = (value: unknown): value is Element => typeof Element !== "undefined" && value instanceof Element;

/** Evento com currentTarget trocado (delegação). Métodos continuam ligados ao evento original. */
const withCurrentTarget = (event: Event, current: HTMLElement): Event =>
  new Proxy(event, {
    get(target, property) {
      if (property === "currentTarget" || property === "delegateTarget") return current;
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });

export class DomQuery {
  readonly elements: HTMLElement[];

  constructor(elements: Iterable<Element> | Element | null | undefined) {
    if (!elements) this.elements = [];
    else if (isElement(elements)) this.elements = [elements as HTMLElement];
    else this.elements = Array.from(elements as Iterable<Element>).filter(isElement) as HTMLElement[];
  }

  get length() {
    return this.elements.length;
  }

  get(index: number): HTMLElement | undefined {
    return this.elements[index < 0 ? this.elements.length + index : index];
  }

  [Symbol.iterator]() {
    return this.elements[Symbol.iterator]();
  }

  /** Procura descendentes (como jQuery.find). */
  find(selector: string) {
    const found = new Set<HTMLElement>();
    for (const element of this.elements) {
      element.querySelectorAll<HTMLElement>(selector).forEach((match) => found.add(match));
    }
    return new DomQuery(found);
  }

  filter(selector: string) {
    return new DomQuery(this.elements.filter((element) => element.matches(selector)));
  }

  closest(selector: string) {
    const found = new Set<HTMLElement>();
    for (const element of this.elements) {
      const match = element.closest<HTMLElement>(selector);
      if (match) found.add(match);
    }
    return new DomQuery(found);
  }

  each(callback: (index: number, element: HTMLElement) => unknown) {
    this.elements.forEach((element, index) => callback.call(element, index, element));
    return this;
  }

  /**
   * Liga um evento em cada elemento (event.currentTarget = o elemento).
   * Com seletor (delegação, como no jQuery): o manipulador só roda quando o alvo está
   * dentro de um elemento que casa com o seletor, e event.currentTarget passa a ser esse elemento.
   */
  on(eventName: string, handler: Handler): DomQuery;
  on(eventName: string, selector: string, handler: Handler): DomQuery;
  on(eventName: string, selectorOrHandler: string | Handler, maybeHandler?: Handler) {
    const selector = typeof selectorOrHandler === "string" ? selectorOrHandler : null;
    const handler = (typeof selectorOrHandler === "function" ? selectorOrHandler : maybeHandler) as Handler | undefined;
    if (!handler) return this;
    for (const name of eventName.split(/\s+/).filter(Boolean)) {
      for (const element of this.elements) {
        element.addEventListener(name, (event) => {
          let current: HTMLElement = element;
          let dispatched: Event = event;
          if (selector) {
            const match = (event.target as HTMLElement | null)?.closest?.(selector) as HTMLElement | null;
            if (!match || !element.contains(match)) return;
            current = match;
            dispatched = withCurrentTarget(event, match);
          }
          const result = handler.call(current, dispatched);
          if (result === false) {
            event.preventDefault();
            event.stopPropagation();
          }
        });
      }
    }
    return this;
  }

  removeAttr(name: string) {
    for (const element of this.elements) element.removeAttribute(name);
    return this;
  }

  trigger(eventName: string) {
    for (const element of this.elements) element.dispatchEvent(new Event(eventName, { bubbles: true }));
    return this;
  }

  val(): any;
  val(value: unknown): DomQuery;
  val(value?: unknown): any {
    if (value === undefined) {
      const element = this.elements[0] as HTMLInputElement | undefined;
      return element ? element.value : undefined;
    }
    for (const element of this.elements) (element as HTMLInputElement).value = String(value ?? "");
    return this;
  }

  prop(name: string): any;
  prop(name: string, value: unknown): DomQuery;
  prop(name: string, value?: unknown): any {
    if (value === undefined) return (this.elements[0] as any)?.[name];
    for (const element of this.elements) (element as any)[name] = value;
    return this;
  }

  attr(name: string): string | undefined;
  attr(name: string, value: unknown): DomQuery;
  attr(name: string, value?: unknown): any {
    if (value === undefined) return this.elements[0]?.getAttribute(name) ?? undefined;
    for (const element of this.elements) element.setAttribute(name, String(value));
    return this;
  }

  html(): string;
  html(markup: string): DomQuery;
  html(markup?: string): any {
    if (markup === undefined) return this.elements[0]?.innerHTML ?? "";
    for (const element of this.elements) element.innerHTML = markup;
    return this;
  }

  text(): string;
  text(value: string): DomQuery;
  text(value?: string): any {
    if (value === undefined) return this.elements[0]?.textContent ?? "";
    for (const element of this.elements) element.textContent = value;
    return this;
  }

  addClass(names: string) {
    const list = names.split(/\s+/).filter(Boolean);
    for (const element of this.elements) element.classList.add(...list);
    return this;
  }

  removeClass(names: string) {
    const list = names.split(/\s+/).filter(Boolean);
    for (const element of this.elements) element.classList.remove(...list);
    return this;
  }

  toggleClass(name: string, force?: boolean) {
    for (const element of this.elements) element.classList.toggle(name, force);
    return this;
  }

  hasClass(name: string) {
    return this.elements.some((element) => element.classList.contains(name));
  }

  empty() {
    for (const element of this.elements) element.replaceChildren();
    return this;
  }

  append(...children: Array<Node | string | DomQuery>) {
    const target = this.elements[0];
    if (!target) return this;
    for (const child of children) {
      if (child instanceof DomQuery) target.append(...child.elements);
      else if (typeof child === "string") target.insertAdjacentHTML("beforeend", child);
      else target.append(child);
    }
    return this;
  }

  remove() {
    for (const element of this.elements) element.remove();
    return this;
  }
}

/** Embrulha um HTMLElement, uma lista ou um objeto jQuery (fichas V1) no DomQuery. */
export const wrapDom = (value: any): DomQuery => {
  if (value instanceof DomQuery) return value;
  if (!value) return new DomQuery(null);
  if (isElement(value)) return new DomQuery(value);
  if (typeof value[Symbol.iterator] !== "function" && typeof value.length === "number") {
    const elements: Element[] = [];
    for (let index = 0; index < (value.length ?? 0); index += 1) {
      const element = value[index];
      if (isElement(element)) elements.push(element);
    }
    return new DomQuery(elements);
  }
  if (typeof value[Symbol.iterator] === "function") return new DomQuery(value);
  return new DomQuery(null);
};

/** Primeiro elemento HTML de um valor (HTMLElement, jQuery ou DomQuery). */
export const firstElement = (value: any): HTMLElement | null => wrapDom(value).get(0) ?? null;
