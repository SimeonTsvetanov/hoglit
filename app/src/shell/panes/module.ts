// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.panes`. */
export const shellPanes = defineModule({
  id: "shell.panes",
  wave: 1,
  what: "One page or two, and where each stands in the window; the hinge between them, swapping the sides",
  needs: ["platform.storage", "platform.window"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
