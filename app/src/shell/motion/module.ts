// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.motion`. */
export const shellMotion = defineModule({
  id: "shell.motion",
  wave: 1,
  what: "All movement in one place: springs, the water surface, flights between screens; stops by itself, off with less motion",
  needs: ["shell.look"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
