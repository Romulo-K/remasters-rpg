import { SYSTEM_ID } from "../constants.js";
import { openApplications } from "../foundry/compat.js";
import { isSwipeActive, swipeTabletWidth, syncOpenWindows } from "./swipe.js";

/**
 * Modo celular (Etapa 12). Funciona sozinho, sem depender de módulos; quando o Swipe
 * (swipe-vtt) está ativo, usa os sinais dele: a classe "swipe-vtt" que ele põe no <body>
 * no modo celular e o detector público globalThis.SwipeVTT.MobileDetection.
 *
 * Com o modo ligado, o <body> recebe "rmrpg-mobile" e o CSS (scss/components/mobile/)
 * abre fichas em tela cheia, ajusta diálogos à largura e aumenta as áreas de toque.
 */
export const MOBILE_SETTING = "mobileMode";
export const MOBILE_CHOICES = ["auto", "always", "never"] as const;
export type MobileChoice = (typeof MOBILE_CHOICES)[number];
export const MOBILE_BODY_CLASS = "rmrpg-mobile";
export { SWIPE_MODULE_ID, isSwipeActive } from "./swipe.js";
/** Classe que o Swipe põe no <body> quando está em modo celular. */
export const SWIPE_BODY_CLASS = "swipe-vtt";

export type MobileEnvironment = {
  /** O Swipe está em modo celular (classe no <body> ou detector dele). */
  swipeMobile: boolean;
  /** Tela de toque (ponteiro "grosso"). */
  coarsePointer: boolean;
  width: number;
  height: number;
  /** Largura até onde o Swipe vale como celular/tablet (a dele, quando disponível). */
  swipeMaxWidth?: number;
};

/** Larguras de referência: celular até 600px no lado menor; o Swipe vale até tablets pequenos. */
export const MOBILE_BREAKPOINTS = { phoneShortSide: 600, touchMaxWidth: 900, swipeMaxWidth: 1024 } as const;

/**
 * Decide se o modo celular fica ligado.
 * - "always"/"never": a escolha da pessoa vale sempre.
 * - "auto": Swipe em modo celular numa tela menor que um tablet grande, ou tela de toque pequena.
 */
export const resolveMobileMode = (choice: unknown, env: MobileEnvironment): boolean => {
  if (choice === "always") return true;
  if (choice === "never") return false;
  const shortSide = Math.min(env.width, env.height);
  if (env.swipeMobile && env.width < (env.swipeMaxWidth ?? MOBILE_BREAKPOINTS.swipeMaxWidth)) return true;
  return env.coarsePointer && (shortSide <= MOBILE_BREAKPOINTS.phoneShortSide || env.width <= MOBILE_BREAKPOINTS.touchMaxWidth);
};

const matches = (query: string) => {
  try {
    return Boolean(globalThis.matchMedia?.(query)?.matches);
  } catch {
    return false;
  }
};

const swipeIsMobile = () => {
  if (!isSwipeActive()) return false;
  if (document.body?.classList.contains(SWIPE_BODY_CLASS)) return true;
  try {
    return Boolean((globalThis as any).SwipeVTT?.MobileDetection?.isMobile?.());
  } catch {
    return false;
  }
};

export const readMobileEnvironment = (): MobileEnvironment => ({
  swipeMobile: swipeIsMobile(),
  coarsePointer: matches("(pointer: coarse)"),
  width: Number(globalThis.innerWidth ?? 1920),
  height: Number(globalThis.innerHeight ?? 1080),
  swipeMaxWidth: swipeTabletWidth(MOBILE_BREAKPOINTS.swipeMaxWidth)
});

const readChoice = (): unknown => {
  try {
    return game.settings.get(SYSTEM_ID, MOBILE_SETTING);
  } catch {
    return "auto";
  }
};

let current = false;

/** O modo celular está ligado agora. */
export const isMobileMode = () => current;

/** Recalcula o modo; se mudou, troca a classe do <body> e redesenha as janelas do sistema. */
export const refreshMobileMode = (options: { rerender?: boolean } = {}) => {
  const next = resolveMobileMode(readChoice(), readMobileEnvironment());
  const changed = next !== current;
  current = next;
  document.body?.classList.toggle(MOBILE_BODY_CLASS, next);
  // Sem "voltar página" ao deslizar para o lado (o gesto troca de aba na ficha).
  if (document.documentElement) document.documentElement.style.overscrollBehaviorX = next ? "none" : "";
  syncOpenWindows();
  if (changed && options.rerender !== false) {
    for (const app of openApplications()) {
      const classes: string[] = Array.from(app?.options?.classes ?? []);
      // Só fichas: redesenhar um diálogo aberto apagaria o que a pessoa já preencheu.
      if (app?.rendered && classes.includes("rmrpg") && classes.includes("sheet") && typeof app.render === "function") app.render();
    }
  }
  return changed;
};

export const registerMobileSettings = () => {
  game.settings.register(SYSTEM_ID, MOBILE_SETTING, {
    name: "RMRPG.Settings.Mobile.Name",
    hint: "RMRPG.Settings.Mobile.Hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      auto: "RMRPG.Settings.Mobile.Choices.auto",
      always: "RMRPG.Settings.Mobile.Choices.always",
      never: "RMRPG.Settings.Mobile.Choices.never"
    },
    default: "auto",
    onChange: () => refreshMobileMode()
  });
};

/** Acompanha rotação, redimensionamento e o Swipe entrando/saindo do modo celular. */
export const initMobileMode = () => {
  refreshMobileMode({ rerender: false });

  let timer: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => refreshMobileMode(), 200);
  };
  globalThis.addEventListener?.("resize", schedule);
  globalThis.addEventListener?.("orientationchange", schedule);
  try {
    globalThis.matchMedia?.("(pointer: coarse)")?.addEventListener?.("change", schedule);
  } catch {
    // Navegadores antigos: só o resize.
  }

  // O Swipe liga/desliga o modo celular trocando classes do <body>.
  if (document.body && typeof MutationObserver !== "undefined") {
    let swipeWasMobile = document.body.classList.contains(SWIPE_BODY_CLASS);
    new MutationObserver(() => {
      const now = document.body.classList.contains(SWIPE_BODY_CLASS);
      if (now !== swipeWasMobile) {
        swipeWasMobile = now;
        schedule();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
};
