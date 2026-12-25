// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.emblems`. */
export const shellEmblems = defineModule({
  id: "shell.emblems",
  wave: 4,
  what: "The emblem and the name of every reward, for each screen that shows one",
  needs: ["core.rewards", "shell.words"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
