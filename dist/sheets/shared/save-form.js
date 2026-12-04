/**
 * Salva o formulário da ficha sem fechá-la, antes de uma ação que altera listas
 * (bônus, traços, categorias...). Funciona com fichas V2 (saveForm → submit) e V1 (_onSubmit).
 */
export const saveSheetForm = async (sheet, event) => {
    if (!sheet)
        return;
    if (typeof sheet.saveForm === "function") {
        await sheet.saveForm();
        return;
    }
    if (typeof sheet._onSubmit === "function") {
        await sheet._onSubmit(event ?? new Event("submit"), { preventClose: true, preventRender: true });
    }
};
