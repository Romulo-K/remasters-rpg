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
