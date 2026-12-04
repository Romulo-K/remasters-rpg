import { bindActorDialogActions } from "./listeners/dialog-actions.js";
import { bindActorInlineActions } from "./listeners/inline-actions.js";
import { bindActorDragReorderListeners } from "./listeners/drag-reorder.js";
import { bindEffectsListeners } from "./effects/listeners.js";

export const activateActorListeners = (sheet: any, html: JQuery) => {
  bindActorDialogActions(sheet, html);
  bindActorInlineActions(sheet, html);
  bindActorDragReorderListeners(sheet, html);
  bindEffectsListeners(sheet, html);
};
