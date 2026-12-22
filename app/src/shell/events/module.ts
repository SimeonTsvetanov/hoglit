// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.events`. */
export const shellEvents = defineModule({
  id: "shell.events",
  wave: 1,
  what: "The event bus",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
