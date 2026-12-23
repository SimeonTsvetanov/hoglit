// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.daylight`. */
export const shellDaylight = defineModule({
  id: "shell.daylight",
  wave: 1,
  what: "The real part of the day from the phone's clock: day, sunset or night, how dark, where the sun is",
  needs: ["core.contracts", "core.sessions"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
