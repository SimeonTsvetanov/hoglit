// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.books`. */
export const engineBooks = defineModule({
  id: "engine.books",
  wave: 1,
  what: "What the engines for texts share: files in a ZIP, markup as a tree, a chapter in HTML with its measures",
  needs: ["core.contracts", "core.text"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
