// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.marks`. */
export const engineMarks = defineModule({
  id: "engine.marks",
  wave: 1,
  what: "Draws highlights, search hits and the spoken sentence behind the letters of a page",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
