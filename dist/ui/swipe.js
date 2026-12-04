/**
 * Integração com o módulo Swipe (swipe-vtt), Etapa 15. Tudo aqui é opcional: sem o Swipe, nada acontece.
 *
 * O Swipe não tem ficha própria para o Remasters, então o toque duplo no token e o carrossel de personagens
 * dele abrem a ficha nativa (a nossa), que no modo celular ocupa a tela inteira. Para a ficha não esconder
 * o Swipe, enquanto uma janela do sistema está aberta no celular:
 * - o <body> recebe "rmrpg-sheet-open" (ficha) / "rmrpg-dialog-open" (diálogo do sistema), e o CSS
 *   (scss/components/mobile) traz o botão e a gaveta de chat do Swipe para cima da ficha, acima da
 *   barra de abas, e esconde os botões de dado/macro;
 * - o <body> recebe também "mobile-sheet-open", a mesma classe que o Swipe usa quando a ficha dele está
 *   aberta, para ele esconder os controles rápidos e o botão de configurações que ficariam por cima.
 *   Só removemos essa classe se fomos nós que a colocamos.
 *
 * API pública usada (globalThis.SwipeVTT): MobileDetection.isMobile(), BREAKPOINTS.LARGE_TABLET,
 * MobileChatDrawer.toggle()/hide().
 */
export const SWIPE_MODULE_ID = "swipe-vtt";
export const SHEET_OPEN_CLASS = "rmrpg-sheet-open";
export const DIALOG_OPEN_CLASS = "rmrpg-dialog-open";
export const SWIPE_SHEET_OPEN_CLASS = "mobile-sheet-open";
const MOBILE_CLASS = "rmrpg-mobile";
/** O Swipe está instalado e ativo neste mundo (não diz se está em modo celular). */
export const isSwipeActive = () => Boolean(game?.modules?.get?.(SWIPE_MODULE_ID)?.active);
/** API pública do Swipe, quando ativo. */
export const swipeApi = () => (isSwipeActive() ? (globalThis.SwipeVTT ?? null) : null);
/** Largura até onde o Swipe considera "tablet" (usa a dele quando disponível). */
export const swipeTabletWidth = (fallback) => {
    const value = Number(swipeApi()?.BREAKPOINTS?.LARGE_TABLET);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};
/** Abre/fecha a gaveta de chat do Swipe. Devolve false sem o Swipe. */
export const toggleSwipeChat = () => {
    const api = swipeApi();
    const drawer = api?.premium?.MobileChatDrawer ?? api?.MobileChatDrawer;
    if (typeof drawer?.toggle !== "function")
        return false;
    drawer.toggle();
    return true;
};
const OPEN_SHEET = ".application.rmrpg.sheet:not(.minimized), .window-app.rmrpg.sheet:not(.minimized)";
const OPEN_DIALOG = ".application.rmrpg-dialog:not(.minimized)";
let weAddedSwipeClass = false;
/** Estado aberto/fechado das janelas do sistema, refletido em classes do <body>. Puro sobre o DOM. */
export const syncOpenWindows = (doc = document) => {
    const body = doc.body;
    if (!body)
        return { sheet: false, dialog: false };
    const mobile = body.classList.contains(MOBILE_CLASS);
    const sheet = mobile && Boolean(doc.querySelector(OPEN_SHEET));
    const dialog = mobile && Boolean(doc.querySelector(OPEN_DIALOG));
    body.classList.toggle(SHEET_OPEN_CLASS, sheet);
    body.classList.toggle(DIALOG_OPEN_CLASS, dialog);
    if (sheet && isSwipeActive() && !body.classList.contains(SWIPE_SHEET_OPEN_CLASS)) {
        body.classList.add(SWIPE_SHEET_OPEN_CLASS);
        weAddedSwipeClass = true;
    }
    else if (!sheet && weAddedSwipeClass) {
        body.classList.remove(SWIPE_SHEET_OPEN_CLASS);
        weAddedSwipeClass = false;
    }
    return { sheet, dialog };
};
/** Observa janelas entrando/saindo da página e o modo celular ligando/desligando. */
export const initSwipeIntegration = () => {
    if (typeof MutationObserver === "undefined" || !document.body)
        return;
    let scheduled = false;
    const schedule = () => {
        if (scheduled)
            return;
        scheduled = true;
        queueMicrotask(() => {
            scheduled = false;
            syncOpenWindows();
        });
    };
    // Janelas são acrescentadas/removidas no <body>; minimizar troca classes delas.
    new MutationObserver((records) => {
        for (const record of records) {
            if (record.type === "childList")
                return schedule();
            const target = record.target;
            if (target === document.body || target.classList?.contains("rmrpg"))
                return schedule();
        }
    }).observe(document.body, { childList: true, attributes: true, attributeFilter: ["class"], subtree: true });
    syncOpenWindows();
};
