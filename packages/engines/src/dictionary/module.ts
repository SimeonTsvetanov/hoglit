// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.dictionary`. */
export const engineDictionary = defineModule({
  id: "engine.dictionary",
  wave: 3,
  what: "StarDict and dictd dictionaries, offline",
  needs: ["core.contracts", "core.text"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
