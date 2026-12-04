import { SYSTEM_ID } from "../constants.js";
import { firstElement } from "./dom.js";
import { openApplications } from "../foundry/compat.js";
/**
 * Temas do sistema (Etapa 11). Cada tema só redefine os tokens de cor/fonte
 * (scss/themes/); fichas, diálogos e cartões de chat usam apenas os tokens.
 */
export const THEMES = ["light", "dark", "punk-city", "hero", "hero-dark", "villain"];
/** Esquema base de cada tema: decide se os elementos nativos do Foundry ficam claros ou escuros. */
export const THEME_SCHEME = {
    light: "light",
    dark: "dark",
    "punk-city": "dark",
    hero: "light",
    "hero-dark": "dark",
    villain: "dark"
};
export const WORLD_THEME_SETTING = "defaultTheme";
export const USER_THEME_SETTING = "sheetTheme";
/** Configuração antiga (booleana) até a versão 1.0.0-rc.1. */
export const LEGACY_PUNK_CITY_SETTING = "punkCityTheme";
const isTheme = (value) => THEMES.includes(value);
/**
 * Escolha final: a do usuário, ou a da mesa quando ele deixou "Padrão da mesa";
 * "Automático" segue o esquema de cores do Foundry (claro/escuro).
 */
export const resolveTheme = (userChoice, worldChoice, foundryScheme) => {
    const choice = !userChoice || userChoice === "world" ? worldChoice : userChoice;
    if (isTheme(choice))
        return choice;
    return foundryScheme === "dark" ? "dark" : "light";
};
/** Esquema de cores das janelas do Foundry (v13+: Configurar interface → Esquema de cores). */
export const foundryColorScheme = () => {
    try {
        const scheme = game.settings.get("core", "uiConfig")?.colorScheme?.applications;
        if (scheme === "dark" || scheme === "light")
            return scheme;
    }
    catch {
        // Configuração inexistente (versões antigas): segue o sistema operacional.
    }
    return globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
};
const readSetting = (key) => {
    try {
        return game.settings.get(SYSTEM_ID, key);
    }
    catch {
        return undefined;
    }
};
export const currentTheme = () => resolveTheme(readSetting(USER_THEME_SETTING), readSetting(WORLD_THEME_SETTING), foundryColorScheme());
/** Classes da raiz de fichas e diálogos: tokens do tema + esquema claro/escuro do Foundry. */
export const themeClassList = (theme = currentTheme()) => [
    "rmrpg-theme",
    `rmrpg-theme-${theme}`,
    "themed",
    `theme-${THEME_SCHEME[theme]}`
];
export const themeClasses = (theme = currentTheme()) => themeClassList(theme).join(" ");
const THEME_CLASS_PATTERN = /^(rmrpg-theme-.+|theme-(light|dark))$/;
/** Troca as classes de tema de um elemento, mantendo as outras. */
export const setThemeClasses = (element, theme = currentTheme()) => {
    if (!element)
        return;
    for (const cls of Array.from(element.classList))
        if (THEME_CLASS_PATTERN.test(cls))
            element.classList.remove(cls);
    element.classList.add(...themeClassList(theme));
};
/** Corpo da página: tokens valem também para o chat e para janelas sem ficha. */
export const applyBodyTheme = (theme = currentTheme()) => {
    const body = document.body;
    if (!body)
        return;
    for (const cls of Array.from(body.classList))
        if (/^rmrpg-theme-/.test(cls))
            body.classList.remove(cls);
    body.classList.add(`rmrpg-theme-${theme}`);
    body.dataset.rmrpgTheme = theme;
};
/**
 * Aplica o tema numa ficha (V1 ou V2) depois do render: a raiz .rmrpg-sheet e a janela.
 * Na V2 o elemento da janela é mantido entre renders; na V1 o conteúdo é recriado a cada render.
 */
export const applySheetTheme = (sheet) => {
    const theme = currentTheme();
    applyBodyTheme(theme);
    const root = firstElement(sheet?.element);
    if (!root)
        return;
    root.classList.add("rmrpg-theme-window");
    for (const cls of Array.from(root.classList))
        if (/^rmrpg-theme-(?!window)/.test(cls))
            root.classList.remove(cls);
    root.classList.add(`rmrpg-theme-${theme}`);
    root.querySelectorAll(".rmrpg-sheet").forEach((el) => setThemeClasses(el, theme));
};
/** Redesenha tudo que é do sistema após mudar o tema. */
export const refreshTheme = () => {
    applyBodyTheme();
    for (const app of openApplications()) {
        if (app?.rendered && typeof app.render === "function")
            app.render();
    }
};
const themeChoices = (withWorld) => ({
    ...(withWorld ? { world: "RMRPG.Settings.Theme.Choices.world" } : {}),
    auto: "RMRPG.Settings.Theme.Choices.auto",
    light: "RMRPG.Settings.Theme.Choices.light",
    dark: "RMRPG.Settings.Theme.Choices.dark",
    "punk-city": "RMRPG.Settings.Theme.Choices.punk-city",
    hero: "RMRPG.Settings.Theme.Choices.hero",
    "hero-dark": "RMRPG.Settings.Theme.Choices.hero-dark",
    villain: "RMRPG.Settings.Theme.Choices.villain"
});
export const registerThemeSettings = () => {
    game.settings.register(SYSTEM_ID, WORLD_THEME_SETTING, {
        name: "RMRPG.Settings.Theme.WorldName",
        hint: "RMRPG.Settings.Theme.WorldHint",
        scope: "world",
        config: true,
        type: String,
        choices: themeChoices(false),
        default: "auto",
        onChange: refreshTheme
    });
    game.settings.register(SYSTEM_ID, USER_THEME_SETTING, {
        name: "RMRPG.Settings.Theme.UserName",
        hint: "RMRPG.Settings.Theme.UserHint",
        scope: "client",
        config: true,
        type: String,
        choices: themeChoices(true),
        default: "world",
        onChange: refreshTheme
    });
    // Mantida só para migrar mundos antigos (o Punk City ligado vira o tema padrão da mesa).
    game.settings.register(SYSTEM_ID, LEGACY_PUNK_CITY_SETTING, {
        scope: "world",
        config: false,
        type: Boolean,
        default: false
    });
};
/** Pronto: aplica o tema, migra o Punk City antigo e acompanha o esquema de cores do Foundry. */
export const initThemes = async () => {
    applyBodyTheme();
    if (game.user?.isGM && readSetting(LEGACY_PUNK_CITY_SETTING) === true) {
        await game.settings.set(SYSTEM_ID, WORLD_THEME_SETTING, "punk-city");
        await game.settings.set(SYSTEM_ID, LEGACY_PUNK_CITY_SETTING, false);
        applyBodyTheme();
    }
    Hooks.on("clientSettingChanged", (key) => {
        if (key === "core.uiConfig")
            refreshTheme();
    });
    globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => refreshTheme());
};
