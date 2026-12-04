import { FormDataExtendedClass } from "../../foundry/compat.js";
/**
 * Envia o formulário de uma ficha ApplicationV2 sem fechar a janela.
 * Usa `submit()` quando existe; senão chama o manipulador de formulário diretamente.
 */
export const submitV2Form = async (app) => {
    if (!app?.isEditable)
        return;
    if (typeof app.submit === "function") {
        await app.submit();
        return;
    }
    const handler = app.options?.form?.handler;
    const form = app.element;
    if (typeof handler !== "function" || !form || !FormDataExtendedClass)
        return;
    const formData = new FormDataExtendedClass(form);
    await handler.call(app, new Event("submit"), form, formData, {});
};
