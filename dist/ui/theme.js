import { SYSTEM_ID } from "../constants.js";
import { firstElement } from "./dom.js";
/**
 * Aplica (ou remove) o tema Punk City numa ficha, V1 ou V2.
 * V1: guarda a classe em options.classes para sobreviver ao re-render.
 * V2: o elemento raiz da janela é mantido entre renders, basta a classe nele.
 */
export const applySheetTheme = (sheet) => {
    const enabled = Boolean(game.settings.get(SYSTEM_ID, "punkCityTheme"));
    document.body?.classList.toggle("punk-city", enabled);
    if (Array.isArray(sheet?.options?.classes)) {
        const classes = new Set(sheet.options.classes);
        if (enabled)
            classes.add("punk-city");
        else
            classes.delete("punk-city");
        sheet.options.classes = Array.from(classes);
    }
    firstElement(sheet?.element)?.classList.toggle("punk-city", enabled);
};
