// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.narrator`. */
export const engineNarrator = defineModule({
  id: "engine.narrator",
  wave: 3,
  what: "Six Bulgarian voices of our own, which speak on the device",
  needs: ["core.contracts", "platform.voice"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
