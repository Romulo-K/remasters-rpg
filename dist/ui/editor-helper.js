import { ProseMirrorElement, legacyEditorHelper } from "../foundry/compat.js";
const escapeHtml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/**
 * Monta o HTML do editor de texto rico.
 * - Somente leitura: mostra o conteúdo enriquecido.
 * - V2: elemento <prose-mirror toggled> (participa do formulário da ficha).
 * - V1: helper clássico {{editor}}.
 */
export const renderRichEditor = (options) => {
    const name = String(options.name ?? "");
    const value = String(options.value ?? "");
    const enriched = String(options.enriched ?? value);
    const extraClass = String(options.class ?? "").trim();
    if (!options.editable) {
        return `<div class="editor rmrpg-editor-readonly ${escapeHtml(extraClass)}"><div class="editor-content">${enriched}</div></div>`;
    }
    if (options.v2 && ProseMirrorElement?.create) {
        const element = ProseMirrorElement.create({
            name,
            value,
            enriched,
            toggled: true,
            compact: false,
            collaborate: false,
            documentUUID: options.documentUUID ? String(options.documentUUID) : undefined
        });
        element.classList.add("rmrpg-prose", ...extraClass.split(/\s+/).filter(Boolean));
        return element.outerHTML;
    }
    const legacy = legacyEditorHelper();
    if (typeof legacy === "function") {
        const result = legacy(enriched, {
            hash: { target: name, button: true, editable: true, engine: "prosemirror", class: extraClass }
        });
        return String(result?.toString?.() ?? result ?? "");
    }
    return `<textarea name="${escapeHtml(name)}" class="${escapeHtml(extraClass)}">${escapeHtml(value)}</textarea>`;
};
/** {{rmrpgEditor name="system.description" value=system.description enriched=enriched.description editable=editable v2=isV2Sheet}} */
export const registerEditorHelper = () => {
    const handlebars = globalThis.Handlebars;
    handlebars?.registerHelper?.("rmrpgEditor", (options) => {
        const html = renderRichEditor((options?.hash ?? {}));
        return new handlebars.SafeString(html);
    });
};
