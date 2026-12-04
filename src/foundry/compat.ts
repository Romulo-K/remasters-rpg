/**
 * Camada de compatibilidade v13/v14.
 *
 * O Foundry v13 moveu quase todas as classes globais para namespaces (`foundry.applications…`,
 * `foundry.documents…`) e mantém os globais antigos só como atalhos obsoletos, que o v14/v15 remove.
 * Todo o sistema deve importar daqui em vez de usar os globais diretamente: se uma API mudar de novo,
 * só este arquivo precisa ser ajustado.
 */
const g = globalThis as any;
const ns = () => g.foundry ?? {};

const pick = (...candidates: Array<() => any>) => {
  for (const candidate of candidates) {
    try {
      const value = candidate();
      if (value) return value;
    } catch (_error) {
      /* tenta o próximo */
    }
  }
  return undefined;
};

/* ---------------------------- Documentos ---------------------------- */

export const ActorDocument: any = pick(() => ns().documents?.Actor, () => g.Actor);
export const ItemDocument: any = pick(() => ns().documents?.Item, () => g.Item);
export const CombatDocument: any = pick(() => ns().documents?.Combat, () => g.Combat);

/* ------------------------- Fichas (Application V1) ------------------------- */
// Etapa 7 troca as fichas por ApplicationV2; até lá usamos as classes V1 pelo namespace.
export const ActorSheetV1: any = pick(() => ns().appv1?.sheets?.ActorSheet, () => g.ActorSheet);
export const ItemSheetV1: any = pick(() => ns().appv1?.sheets?.ItemSheet, () => g.ItemSheet);
export const DialogV1: any = pick(() => ns().appv1?.api?.Dialog, () => g.Dialog);

/* --------------------------- Application V2 --------------------------- */

export const ApplicationV2Api: any = pick(() => ns().applications?.api);
export const DialogV2: any = pick(() => ns().applications?.api?.DialogV2);
export const HandlebarsApplicationMixin: any = pick(() => ns().applications?.api?.HandlebarsApplicationMixin);
export const ActorSheetV2: any = pick(() => ns().applications?.sheets?.ActorSheetV2);
export const ItemSheetV2: any = pick(() => ns().applications?.sheets?.ItemSheetV2);

/* ------------------------------ Utilitários ------------------------------ */

export const renderTemplate = (path: string, data: Record<string, unknown>): Promise<string> => {
  const fn = pick(() => ns().applications?.handlebars?.renderTemplate, () => g.renderTemplate);
  return fn(path, data);
};

export const loadTemplates = (paths: string[] | Record<string, string>): Promise<unknown> => {
  const fn = pick(() => ns().applications?.handlebars?.loadTemplates, () => g.loadTemplates);
  return fn(paths);
};

export const getTextEditor = (): any =>
  pick(() => ns().applications?.ux?.TextEditor?.implementation, () => ns().applications?.ux?.TextEditor, () => g.TextEditor);

export const enrichHTML = (content: string, options: Record<string, unknown> = {}): Promise<string> =>
  getTextEditor().enrichHTML(content, { async: true, ...options });

export const getDragEventData = (event: DragEvent | Event): any => getTextEditor().getDragEventData(event);

/* ------------------------------ Registro de fichas ------------------------------ */

const sheetConfig = () => pick(() => ns().applications?.apps?.DocumentSheetConfig, () => g.DocumentSheetConfig);

export const registerSheet = (documentClass: any, scope: string, sheetClass: any, options: Record<string, unknown>) => {
  const config = sheetConfig();
  if (config?.registerSheet) return config.registerSheet(documentClass, scope, sheetClass, options);
  const collection = documentClass === ActorDocument ? g.Actors : g.Items;
  return collection.registerSheet(scope, sheetClass, options);
};

export const unregisterSheet = (documentClass: any, scope: string, sheetClass: any) => {
  if (!sheetClass) return;
  const config = sheetConfig();
  if (config?.unregisterSheet) return config.unregisterSheet(documentClass, scope, sheetClass);
  const collection = documentClass === ActorDocument ? g.Actors : g.Items;
  return collection.unregisterSheet(scope, sheetClass);
};

/** Geração do Foundry em execução (13, 14…). */
export const foundryGeneration = () => Number(g.game?.release?.generation ?? 13);

/* ------------------------------ Rolagens e chat ------------------------------ */

export const Roll: any = pick(() => ns().dice?.Roll, () => g.Roll);
export const ChatMessage: any = pick(() => ns().documents?.ChatMessage, () => g.ChatMessage);

export const fromUuid = (uuid: string): Promise<any> => {
  const fn = pick(() => ns().utils?.fromUuid, () => g.fromUuid);
  return fn(uuid);
};

export const fromUuidSync = (uuid: string): any => {
  const fn = pick(() => ns().utils?.fromUuidSync, () => g.fromUuidSync);
  return fn ? fn(uuid) : null;
};

/* ------------------------------ Editor de texto rico ------------------------------ */

/** Elemento <prose-mirror> (v13+). */
export const ProseMirrorElement: any = pick(() => ns().applications?.elements?.HTMLProseMirrorElement);

/** Helper Handlebars clássico {{editor}} (fichas V1). */
export const legacyEditorHelper = (): any =>
  pick(() => ns().applications?.handlebars?.editor, () => (g as any).HandlebarsHelpers?.editor);

/** Todas as janelas abertas (V1 em ui.windows e V2 em foundry.applications.instances). */
export const openApplications = (): any[] => {
  const apps = new Set<any>(Object.values((g.ui?.windows ?? {}) as Record<string, any>));
  const instances = ns().applications?.instances;
  if (instances?.values) for (const app of instances.values()) apps.add(app);
  return Array.from(apps);
};

/** FormDataExtended (v13+: foundry.applications.ux). */
export const FormDataExtendedClass: any = pick(
  () => ns().applications?.ux?.FormDataExtended,
  () => g.FormDataExtended
);
