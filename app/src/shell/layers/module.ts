// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { layersWords } from "./words.ts";

/** Describes `shell.layers`. */
export const shellLayers = defineModule({
  id: "shell.layers",
  wave: 1,
  what: "Library below, reader and player above, then sheets, an alert on top; the Back button",
  needs: [
    "platform.storage",
    "shell.registry",
    "shell.panes",
    "shell.look",
    "shell.motion",
    "shell.words",
  ],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: layersWords,
});
