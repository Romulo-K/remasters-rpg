import { SYSTEM_ID } from "../constants.js";
import { firstElement } from "./dom.js";
/** Só fichas V1 guardam a classe em options.classes; na V2 as opções são somente-leitura. */
const canWriteClasses = (options) => {
    if (!options || !Array.isArray(options.classes) || Object.isFrozen(options))
        return false;
    const descriptor = Object.getOwnPropertyDescriptor(options, "classes");
    return !descriptor || Boolean(descriptor.writable || descriptor.set);
};
/**
 * Aplica (ou remove) o tema Punk City numa ficha, V1 ou V2.
 * V1: guarda a classe em options.classes para sobreviver ao re-render.
 * V2: o elemento raiz da janela é mantido entre renders, basta a classe nele.
 */
export const applySheetTheme = (sheet) => {
    const enabled = Boolean(game.settings.get(SYSTEM_ID, "punkCityTheme"));
    document.body?.classList.toggle("punk-city", enabled);
    if (canWriteClasses(sheet?.options)) {
        try {
            const classes = new Set(sheet.options.classes);
            if (enabled)
                classes.add("punk-city");
            else
                classes.delete("punk-city");
            sheet.options.classes = Array.from(classes);
        }
        catch {
            // Opções protegidas: a classe no elemento já basta.
        }
    }
    firstElement(sheet?.element)?.classList.toggle("punk-city", enabled);
};
