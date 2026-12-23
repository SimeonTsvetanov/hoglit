// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `platform.window`. */
export const platformWindow = defineModule({
  id: "platform.window",
  wave: 1,
  what: "The window: its size, a hinge that divides it, how the device is held; says when they change",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
