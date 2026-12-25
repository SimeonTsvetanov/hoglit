// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.player`. */
export const enginePlayer = defineModule({
  id: "engine.player",
  wave: 1,
  what: "One audio timeline over many files; speed; silence skipping and an equalizer later",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
