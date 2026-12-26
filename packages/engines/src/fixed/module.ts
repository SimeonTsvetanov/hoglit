// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.fixed`. */
export const engineFixed = defineModule({
  id: "engine.fixed",
  wave: 1,
  what: "Shows fixed pages (PDF, comics): zoom, fit, spreads; a second page renderer that the reader shows through the same socket",
  needs: ["core.contracts", "core.locator", "engine.pages"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
