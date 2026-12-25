// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.pages`. */
export const enginePages = defineModule({
  id: "engine.pages",
  wave: 1,
  what: "Lays out flowing text in pages; themes, fonts, page turns",
  needs: [
    "core.contracts",
    "core.library",
    "core.locator",
    "core.pagebreak",
    "core.text",
    "engine.marks",
  ],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
