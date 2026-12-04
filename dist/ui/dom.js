const isElement = (value) => typeof Element !== "undefined" && value instanceof Element;
/** Evento com currentTarget trocado (delegação). Métodos continuam ligados ao evento original. */
const withCurrentTarget = (event, current) => new Proxy(event, {
    get(target, property) {
        if (property === "currentTarget" || property === "delegateTarget")
            return current;
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
    }
});
export class DomQuery {
    elements;
    constructor(elements) {
        if (!elements)
            this.elements = [];
        else if (isElement(elements))
            this.elements = [elements];
        else
            this.elements = Array.from(elements).filter(isElement);
    }
    get length() {
        return this.elements.length;
    }
    get(index) {
        return this.elements[index < 0 ? this.elements.length + index : index];
    }
    [Symbol.iterator]() {
        return this.elements[Symbol.iterator]();
    }
    /** Procura descendentes (como jQuery.find). */
    find(selector) {
        const found = new Set();
        for (const element of this.elements) {
            element.querySelectorAll(selector).forEach((match) => found.add(match));
        }
        return new DomQuery(found);
    }
    filter(selector) {
        return new DomQuery(this.elements.filter((element) => element.matches(selector)));
    }
    closest(selector) {
        const found = new Set();
        for (const element of this.elements) {
            const match = element.closest(selector);
            if (match)
                found.add(match);
        }
        return new DomQuery(found);
    }
    each(callback) {
        this.elements.forEach((element, index) => callback.call(element, index, element));
        return this;
    }
    on(eventName, selectorOrHandler, maybeHandler) {
        const selector = typeof selectorOrHandler === "string" ? selectorOrHandler : null;
        const handler = (typeof selectorOrHandler === "function" ? selectorOrHandler : maybeHandler);
        if (!handler)
            return this;
        for (const name of eventName.split(/\s+/).filter(Boolean)) {
            for (const element of this.elements) {
                element.addEventListener(name, (event) => {
                    let current = element;
                    let dispatched = event;
                    if (selector) {
                        const match = event.target?.closest?.(selector);
                        if (!match || !element.contains(match))
                            return;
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
    removeAttr(name) {
        for (const element of this.elements)
            element.removeAttribute(name);
        return this;
    }
    trigger(eventName) {
        for (const element of this.elements)
            element.dispatchEvent(new Event(eventName, { bubbles: true }));
        return this;
    }
    val(value) {
        if (value === undefined) {
            const element = this.elements[0];
            return element ? element.value : undefined;
        }
        for (const element of this.elements)
            element.value = String(value ?? "");
        return this;
    }
    prop(name, value) {
        if (value === undefined)
            return this.elements[0]?.[name];
        for (const element of this.elements)
            element[name] = value;
        return this;
    }
    attr(name, value) {
        if (value === undefined)
            return this.elements[0]?.getAttribute(name) ?? undefined;
        for (const element of this.elements)
            element.setAttribute(name, String(value));
        return this;
    }
    html(markup) {
        if (markup === undefined)
            return this.elements[0]?.innerHTML ?? "";
        for (const element of this.elements)
            element.innerHTML = markup;
        return this;
    }
    text(value) {
        if (value === undefined)
            return this.elements[0]?.textContent ?? "";
        for (const element of this.elements)
            element.textContent = value;
        return this;
    }
    addClass(names) {
        const list = names.split(/\s+/).filter(Boolean);
        for (const element of this.elements)
            element.classList.add(...list);
        return this;
    }
    removeClass(names) {
        const list = names.split(/\s+/).filter(Boolean);
        for (const element of this.elements)
            element.classList.remove(...list);
        return this;
    }
    toggleClass(name, force) {
        for (const element of this.elements)
            element.classList.toggle(name, force);
        return this;
    }
    hasClass(name) {
        return this.elements.some((element) => element.classList.contains(name));
    }
    empty() {
        for (const element of this.elements)
            element.replaceChildren();
        return this;
    }
    append(...children) {
        const target = this.elements[0];
        if (!target)
            return this;
        for (const child of children) {
            if (child instanceof DomQuery)
                target.append(...child.elements);
            else if (typeof child === "string")
                target.insertAdjacentHTML("beforeend", child);
            else
                target.append(child);
        }
        return this;
    }
    remove() {
        for (const element of this.elements)
            element.remove();
        return this;
    }
}
/** Embrulha um HTMLElement, uma lista ou um objeto jQuery (fichas V1) no DomQuery. */
export const wrapDom = (value) => {
    if (value instanceof DomQuery)
        return value;
    if (!value)
        return new DomQuery(null);
    if (isElement(value))
        return new DomQuery(value);
    if (typeof value[Symbol.iterator] !== "function" && typeof value.length === "number") {
        const elements = [];
        for (let index = 0; index < (value.length ?? 0); index += 1) {
            const element = value[index];
            if (isElement(element))
                elements.push(element);
        }
        return new DomQuery(elements);
    }
    if (typeof value[Symbol.iterator] === "function")
        return new DomQuery(value);
    return new DomQuery(null);
};
/** Primeiro elemento HTML de um valor (HTMLElement, jQuery ou DomQuery). */
export const firstElement = (value) => wrapDom(value).get(0) ?? null;
