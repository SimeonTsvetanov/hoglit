// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.convert`. */
export const engineConvert = defineModule({
  id: "engine.convert",
  wave: 6,
  what: "Writes an opened book as a file of another format, with pictures that an e-ink reader can show, and cuts and joins recordings without changing their sound",
  needs: ["core.contracts", "core.convert", "core.text", "engine.books"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
