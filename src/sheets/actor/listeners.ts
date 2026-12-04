import { bindActorDialogActions } from "./listeners/dialog-actions.js";
import { bindActorInlineActions } from "./listeners/inline-actions.js";
import { bindActorDragReorderListeners } from "./listeners/drag-reorder.js";

export const activateActorListeners = (sheet: any, html: JQuery) => {
  bindActorDialogActions(sheet, html);
  bindActorInlineActions(sheet, html);
  bindActorDragReorderListeners(sheet, html);
};
