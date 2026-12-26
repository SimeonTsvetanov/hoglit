// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.reading`. */
export const shellReading = defineModule({
  id: "shell.reading",
  wave: 1,
  what: "The open book for every module that adds to it: its page, what is selected, the marks on it, the way to a place",
  needs: ["core.contracts", "core.library", "core.sessions", "platform.storage", "shell.layers"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
