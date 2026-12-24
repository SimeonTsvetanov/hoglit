// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.look`. */
export const shellLook = defineModule({
  id: "shell.look",
  wave: 1,
  // docs/DECISIONS.md, 2026-12-23, wave 1, answer 16.
  what: "Replaceable looks (one value file each), fonts, motion setting; follows the day when set to Automatic; E-ink mode after the first release",
  needs: ["core.contracts", "core.library", "platform.storage", "shell.daylight"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
