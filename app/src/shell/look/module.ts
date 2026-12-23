// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.look`. */
export const shellLook = defineModule({
  id: "shell.look",
  wave: 1,
  what: "Replaceable looks (one value file each), fonts, motion setting, E-ink mode; follows the day when set to Automatic",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
